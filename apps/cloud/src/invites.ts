/**
 * Invite routes for /cloud/v1/invites.
 *
 * POST   /invites           — owner makes a single-use invite link, valid 7 days
 * GET    /invites           — list invites (owner only)
 */

import { Env, json, accountFromRequest } from "./index";
import { type ExecutionContext } from "@cloudflare/workers-types";

export async function handleInvites(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const acct = await accountFromRequest(request, env);
  if (!acct) return json({ error: "sign in" }, 401);

  // Only the owner may create invites.
  const me = await env.DB.prepare("SELECT role FROM accounts WHERE id = ?").bind(acct.id).first<{ role: string }>();
  if (!me || me.role !== "owner") return json({ error: "only the owner can invite" }, 403);

  if (request.method === "POST") return makeInvite(request, env, acct.id);
  if (request.method === "GET") return listInvites(env, acct.id);
  return json({ error: "method not allowed" }, 405);
}

async function makeInvite(request: Request, env: Env, ownerId: string): Promise<Response> {
  const code = crypto.randomUUID().replace(/-/g, "").slice(0, 22);
  const codeHash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(code))
    .then((b) => Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, "0")).join(""));
  const id = crypto.randomUUID().replace(/-/g, "");
  const expiresAt = Math.floor(Date.now() / 1000) + 7 * 24 * 60 * 60;

  await env.DB.prepare(
    "INSERT INTO invites (id, code_hash, made_by, expires_at) VALUES (?, ?, ?, ?)"
  ).bind(id, codeHash, ownerId, expiresAt).run();

  return json({ ok: true, code, expires_at: expiresAt });
}

async function listInvites(env: Env, accountId: string): Promise<Response> {
  const { results } = await env.DB.prepare(
    `SELECT id, made_by, expires_at, used_by, created_at FROM invites WHERE made_by = ? ORDER BY created_at DESC`
  ).bind(accountId).all();
  return json({ invites: results ?? [] });
}
