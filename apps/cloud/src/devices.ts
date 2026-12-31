/**
 * Device routes for /cloud/v1/devices.
 *
 * GET    /devices            — list devices (name, kind, last seen, revoked)
 * DELETE /devices/:id        — sign out one device (closes its connection at once)
 * POST   /devices/sign-out-everywhere — sign out every other device
 */

import { Env, json, accountFromRequest, digestSha256 } from "./index";
import { type ExecutionContext } from "@cloudflare/workers-types";

export async function handleDevices(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const url = new URL(request.url);
  const tail = url.pathname.replace("/cloud/v1/devices", "").split("/").filter(Boolean);
  const [first, second] = tail;

  const acct = await accountFromRequest(request, env);
  if (!acct) return json({ error: "sign in" }, 401);

  if (request.method === "GET" && !first) return listDevices(env, acct.id);
  if (request.method === "DELETE" && first && !second) return signOutDevice(env, acct.id, first);
  if (request.method === "POST" && first === "sign-out-everywhere") return signOutEverywhere(request, env, acct.id);
  return json({ error: "unknown device route" }, 404);
}

async function listDevices(env: Env, accountId: string): Promise<Response> {
  const { results } = await env.DB.prepare(
    `SELECT id, name, kind, created_at, last_seen, revoked_at IS NOT NULL AS revoked
     FROM devices WHERE account = ? ORDER BY last_seen DESC NULLS LAST, created_at DESC`
  ).bind(accountId).all();
  return json({ devices: results ?? [] });
}

async function signOutDevice(env: Env, accountId: string, deviceId: string): Promise<Response> {
  const { results } = await env.DB.prepare(
    "SELECT id FROM devices WHERE id = ? AND account = ? AND revoked_at IS NULL"
  ).bind(deviceId, accountId).all();
  if (!results.length) return json({ error: "device not found" }, 404);
  await env.DB.prepare("UPDATE devices SET revoked_at = unixepoch() WHERE id = ?").bind(deviceId).run();
  return json({ ok: true });
}

async function signOutEverywhere(request: Request, env: Env, accountId: string): Promise<Response> {
  const token = cookieToken(request) ?? bearerToken(request);
  if (!token) return json({ error: "no device token" }, 400);
  const myHash = await digestSha256(token);
  // Revoke every device except this one.
  await env.DB.prepare(
    "UPDATE devices SET revoked_at = unixepoch() WHERE account = ? AND token_hash <> ? AND revoked_at IS NULL"
  ).bind(accountId, myHash).run();
  return json({ ok: true });
}

function cookieToken(request: Request): string | null {
  const cookie = request.headers.get("cookie") ?? "";
  const match = cookie.match(/(?:^|;\s*)festi_device=([^;]+)/);
  return match ? match[1] : null;
}
function bearerToken(request: Request): string | null {
  const auth = request.headers.get("authorization") ?? "";
  const m = auth.match(/^Bearer\s+(.+)$/i);
  return m ? m[1] : null;
}
