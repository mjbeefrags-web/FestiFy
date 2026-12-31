/**
 * Account route for /cloud/v1/account — delete everything after typing the password.
 *
 * DELETE /account — requires the current password hash in the body; removes the account,
 *   its devices, records, plays and files (R2 objects).
 */

import { Env, json, accountFromRequest, digestSha256 } from "./index";
import { type ExecutionContext } from "@cloudflare/workers-types";

export async function handleAccount(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const acct = await accountFromRequest(request, env);
  if (!acct) return json({ error: "sign in" }, 401);

  if (request.method !== "DELETE") return json({ error: "method not allowed" }, 405);

  let body: { passwordHash: string };
  try { body = await request.json(); } catch { return json({ error: "bad json" }, 400); }
  if (!body.passwordHash) return json({ error: "password required to delete everything" }, 400);

  const row = await env.DB.prepare("SELECT password_hash FROM accounts WHERE id = ?").bind(acct.id).first();
  if (!row || row.password_hash !== body.passwordHash) {
    return json({ error: "password is wrong" }, 401);
  }

  // Remove the account's R2 objects.
  const { objects } = await env.FILES.list({ prefix: `${acct.id}/` });
  for (const o of objects) await env.FILES.delete(o.key);

  // Drop all account data (cascades delete devices, records, plays, files rows, invites/link_codes made by it).
  await env.DB.prepare("DELETE FROM accounts WHERE id = ?").bind(acct.id).run();

  return json({ ok: true });
}
