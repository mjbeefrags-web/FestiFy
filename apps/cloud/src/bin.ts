/**
 * Bin routes for /cloud/v1/bin.
 *
 * GET    /bin         — list binned files (restorable for 30 days)
 * POST   /bin/restore — restore a binned file
 * POST   /bin/empty   — empty the bin (permanent)
 */

import { Env, json, accountFromRequest, digestSha256 } from "./index";
import { type ExecutionContext } from "@cloudflare/workers-types";

const BIN_DAYS = 30;

export async function handleBin(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const url = new URL(request.url);
  const acct = await accountFromRequest(request, env);
  if (!acct) return json({ error: "sign in" }, 401);

  if (request.method === "GET") return listBin(env, acct.id);
  if (request.method === "POST") {
    const tail = url.pathname.replace("/cloud/v1/bin", "").split("/").filter(Boolean);
    const [action] = tail;
    if (action === "restore") return restoreBin(request, env, acct.id);
    if (action === "empty") return emptyBin(env, acct.id);
  }
  return json({ error: "unknown bin route" }, 404);
}

async function listBin(env: Env, accountId: string): Promise<Response> {
  const cutoff = Math.floor(Date.now() / 1000) - BIN_DAYS * 24 * 60 * 60;
  const { results } = await env.DB.prepare(
    `SELECT sha256, size, type, date_binned FROM files
     WHERE account = ? AND state = 'binned' AND date_binned > ?
     ORDER BY date_binned DESC`
  ).bind(accountId, cutoff).all();
  return json({ bin: results ?? [], restorable_for_days: BIN_DAYS });
}

async function restoreBin(request: Request, env: Env, accountId: string): Promise<Response> {
  let body: { sha256: string };
  try { body = await request.json(); } catch { return json({ error: "bad json" }, 400); }
  if (!body.sha256) return json({ error: "sha256 required" }, 400);

  const row = await env.DB.prepare(
    "SELECT size FROM files WHERE account = ? AND sha256 = ? AND state = 'binned'"
  ).bind(accountId, body.sha256).first<{ size: number }>();
  if (!row) return json({ error: "nothing binned to restore" }, 404);

  await env.DB.prepare(
    "UPDATE files SET state = 'stored', date_binned = NULL WHERE account = ? AND sha256 = ?"
  ).bind(accountId, body.sha256).run();
  await env.DB.prepare("UPDATE accounts SET storage_used = storage_used + ? WHERE id = ?").bind(row.size, accountId).run();
  return json({ ok: true });
}

async function emptyBin(env: Env, accountId: string): Promise<Response> {
  const { results } = await env.DB.prepare(
    "SELECT sha256, size FROM files WHERE account = ? AND state = 'binned'"
  ).bind(accountId).all<{ sha256: string; size: number }>();
  let freed = 0;
  for (const f of results ?? []) {
    await env.FILES.delete(`${accountId}/${f.sha256}`);
    freed += f.size;
  }
  await env.DB.prepare(
    "DELETE FROM files WHERE account = ? AND state = 'binned'"
  ).bind(accountId).run();
  await env.DB.prepare("UPDATE accounts SET storage_used = storage_used - ? WHERE id = ?").bind(freed, accountId).run();
  return json({ ok: true, freed });
}
