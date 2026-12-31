/**
 * Usage route for /cloud/v1/usage — used and left storage.
 */

import { Env, json, accountFromRequest } from "./index";
import { type ExecutionContext } from "@cloudflare/workers-types";

const TOTAL_LIMIT = 9_742_459_904; // 9 GB

export async function handleUsage(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const acct = await accountFromRequest(request, env);
  if (!acct) return json({ error: "sign in" }, 401);

  const row = await env.DB.prepare(
    "SELECT storage_limit, storage_used FROM accounts WHERE id = ?"
  ).bind(acct.id).first<{ storage_limit: number; storage_used: number }>();
  if (!row) return json({ error: "account not found" }, 404);

  return json({
    used: row.storage_used,
    limit: row.storage_limit,
    left: Math.max(0, row.storage_limit - row.storage_used),
  });
}
