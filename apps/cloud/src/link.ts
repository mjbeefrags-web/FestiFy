/**
 * Link-code routes for /cloud/v1/link.
 *
 * TVs and keyboard-less screens show a QR code and an 8-character code (valid 10 min,
 * single use). A signed-in phone opens it, sees the device's name and presses Allow.
 *
 * POST   /link/start        — signed-in device creates a link code for a new device
 * GET    /link/look?code=X  — public: show the device name for a code (no sign-in)
 * POST   /link/allow        — signed-in phone approves a code
 * POST   /link/claim        — the TV claims the code with its own device token
 */

import { Env, json, accountFromRequest, digestSha256 } from "./index";
import { type ExecutionContext } from "@cloudflare/workers-types";

export async function handleLink(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const url = new URL(request.url);
  const tail = url.pathname.replace("/cloud/v1/link", "").split("/").filter(Boolean);
  const [action] = tail;

  if (request.method === "GET" && action === "look") return look(request, env);
  const acct = await accountFromRequest(request, env);
  if (!acct) return json({ error: "sign in" }, 401);

  if (request.method === "POST" && action === "start") return start(request, env, acct);
  if (request.method === "POST" && action === "allow") return allow(request, env, acct.id);
  if (request.method === "POST" && action === "claim") return claim(request, env, acct);
  return json({ error: "unknown link route" }, 404);
}

function makeCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no look-alikes
  let code = "";
  for (let i = 0; i < 8; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

async function start(request: Request, env: Env, acct: { id: string }): Promise<Response> {
  let body: { deviceName: string };
  try { body = await request.json(); } catch { return json({ error: "bad json" }, 400); }
  if (!body.deviceName) return json({ error: "device name required" }, 400);

  const code = makeCode();
  const codeHash = await digestSha256(code);
  const id = crypto.randomUUID().replace(/-/g, "");
  const expiresAt = Math.floor(Date.now() / 1000) + 10 * 60;

  await env.DB.prepare(
    "INSERT INTO link_codes (id, code_hash, made_by, device_name, expires_at) VALUES (?, ?, ?, ?, ?)"
  ).bind(id, codeHash, acct.id, body.deviceName, expiresAt).run();

  return json({ ok: true, code, expires_at: expiresAt });
}

async function look(request: Request, env: Env): Promise<Response> {
  const code = new URL(request.url).searchParams.get("code") ?? "";
  if (!code) return json({ error: "code required" }, 400);
  const row = await env.DB.prepare(
    "SELECT device_name, expires_at, used_by FROM link_codes WHERE code_hash = ? AND expires_at > unixepoch()"
  ).bind(await digestSha256(code)).first<{ device_name: string; expires_at: number; used_by: string | null }>();
  if (!row) return json({ error: "code not found or expired" }, 404);
  return json({ device_name: row.device_name, expires_at: row.expires_at, used: !!row.used_by });
}

async function allow(request: Request, env: Env, accountId: string): Promise<Response> {
  let body: { code: string };
  try { body = await request.json(); } catch { return json({ error: "bad json" }, 400); }
  if (!body.code) return json({ error: "code required" }, 400);

  const row = await env.DB.prepare(
    "SELECT id, made_by, device_name FROM link_codes WHERE code_hash = ? AND used_by IS NULL AND expires_at > unixepoch()"
  ).bind(await digestSha256(body.code)).first<{ id: string; made_by: string; device_name: string }>();
  if (!row) return json({ error: "code not found or already used" }, 404);
  if (row.made_by !== accountId) return json({ error: "not your code to allow" }, 403);

  await env.DB.prepare("UPDATE link_codes SET used_by = ? WHERE id = ?").bind(accountId, row.id).run();
  return json({ ok: true, device_name: row.device_name });
}

async function claim(request: Request, env: Env, acct: { id: string }): Promise<Response> {
  let body: { code: string; deviceName: string; deviceKind: string };
  try { body = await request.json(); } catch { return json({ error: "bad json" }, 400); }
  if (!body.code || !body.deviceName || !body.deviceKind) return json({ error: "code, device name and kind required" }, 400);

  const row = await env.DB.prepare(
    "SELECT id, made_by FROM link_codes WHERE code_hash = ? AND used_by IS NOT NULL AND expires_at > unixepoch()"
  ).bind(await digestSha256(body.code)).first<{ id: string; made_by: string }>();
  if (!row) return json({ error: "code not found, not allowed, or expired" }, 404);
  if (row.made_by !== acct.id) return json({ error: "this code belongs to another account" }, 403);

  const token = crypto.randomUUID().replace(/-/g, "") + crypto.randomUUID().replace(/-/g, "");
  const tokenHash = await digestSha256(token);
  const deviceId = crypto.randomUUID().replace(/-/g, "");

  await env.DB.prepare(
    "INSERT INTO devices (id, account, name, kind, token_hash) VALUES (?, ?, ?, ?, ?)"
  ).bind(deviceId, acct.id, body.deviceName, body.deviceKind, tokenHash).run();
  await env.DB.prepare("UPDATE link_codes SET used_by = NULL WHERE id = ?").bind(row.id).run(); // single use done

  const res = json({ ok: true, device: deviceId, token });
  res.headers.append("set-cookie", `festi_device=${token}; HttpOnly; Secure; SameSite=Strict; Path=/cloud/; Max-Age=${60 * 60 * 24 * 30}`);
  return res;
}
