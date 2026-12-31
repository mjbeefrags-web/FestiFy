/**
 * Export route for /cloud/v1/export — all of the account's library data as one JSON file.
 */

import { Env, json, accountFromRequest } from "./index";
import { type ExecutionContext } from "@cloudflare/workers-types";

export async function handleExport(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const acct = await accountFromRequest(request, env);
  if (!acct) return json({ error: "sign in" }, 401);

  const [records, plays] = await Promise.all([
    env.DB.prepare("SELECT kind, uid, fields, clock, deleted_at FROM records WHERE account = ?").bind(acct.id).all(),
    env.DB.prepare("SELECT uid, song_uid, when_at, seconds, device FROM plays WHERE account = ?").bind(acct.id).all(),
  ]);

  const payload = {
    account: acct.id,
    exported_at: Math.floor(Date.now() / 1000),
    records: records.results ?? [],
    plays: plays.results ?? [],
  };

  return new Response(JSON.stringify(payload), {
    status: 200,
    headers: {
      "content-type": "application/json",
      "content-disposition": `attachment; filename="festi-export-${acct.id}.json"`,
      "access-control-allow-origin": "*",
    },
  });
}
