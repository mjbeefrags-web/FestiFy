/**
 * Sync routes for /cloud/v1/changes.
 *
 * POST /changes — send a batch of changes (up to 100). The account's Durable Object
 *   merges them one batch at a time, assigns sequence numbers, writes to D1, fans out.
 * GET  /changes?since=N — fetch changes after the last sequence this device saw.
 *
 * The DO is the single serialiser per account; two devices can never interleave.
 */

import { Env, json, accountFromRequest } from "./index";
import { type ExecutionContext } from "@cloudflare/workers-types";

export async function handleSync(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const acct = await accountFromRequest(request, env);
  if (!acct) return json({ error: "sign in" }, 401);

  // One Durable Object per account — all of this account's changes flow through it.
  const stub = env.ACCOUNT_DO.idFromName(acct.id);
  const doStub = env.ACCOUNT_DO.get(stub);
  return doStub.fetch(request);
}
