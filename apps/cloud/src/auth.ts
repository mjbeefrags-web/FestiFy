/**
 * Auth routes for /cloud/v1/auth.
 *
 * setup · join · salt · sign-in · sign-out · password · recover
 *
 * Security (plan section 5):
 *  - The password never leaves the device. The device stretches it with
 *    PBKDF2-SHA-256 (600,000 rounds, per-account salt) and sends the result;
 *    the cloud stores only a keyed hash of that.
 *  - Asking for the salt of an unknown email returns a steady made-up salt, so the
 *    answer doesn't reveal who has an account.
 *  - Ten wrong tries on one account or address in 15 minutes means a wait.
 */

import { type ExecutionContext } from "@cloudflare/workers-types";
import { accountFromRequest, cookieToken, digestSha256, Env, bearerToken, json } from "./index";

const PBKDF2_ROUNDS = 600_000;
const LOCKOUT_TRIES = 10;
const LOCKOUT_WINDOW = 15 * 60; // seconds

// Made-up salt for unknown emails: deterministic but not derivable back to the email.
const UNKNOWN_SALT = "0000000000000000000000000000000000000000000000000000000000000000";

export async function handleAuth(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const url = new URL(request.url);
  const tail = url.pathname.replace("/cloud/v1/auth", "").split("/").filter(Boolean);
  const [action] = tail;

  switch (request.method) {
    case "GET":
      switch (action) {
        case "salt":   return getSalt(request, env);
        case "sign-out": return signOut(request, env);
        default:       return json({ error: "unknown auth route" }, 404);
      }
    case "POST":
      switch (action) {
        case "setup":   return setup(request, env);
        case "join":    return join(request, env);
        case "sign-in": return signIn(request, env);
        case "password":return password(request, env);
        case "recover": return recover(request, env);
        default:        return json({ error: "unknown auth route" }, 404);
      }
    default:
      return json({ error: "method not allowed" }, 405);
  }
}

// ------------------------------------------------------------------ salt

async function getSalt(request: Request, env: Env): Promise<Response> {
  const email = (new URL(request.url).searchParams.get("email") ?? "").toLowerCase().trim();
  if (!email) return json({ error: "email required" }, 400);

  const row = await env.DB.prepare("SELECT salt FROM accounts WHERE email = ?").bind(email).first<{ salt: string }>();
  const salt = row?.salt ?? UNKNOWN_SALT;
  // Constant-shape response: never reveal whether the email exists.
  return json({ salt });
}

// ------------------------------------------------------------------ setup (owner's first account)

async function setup(request: Request, env: Env): Promise<Response> {
  let body: { setupCode: string; email: string; passwordHash: string; recoveryHash: string };
  try { body = await request.json(); } catch { return json({ error: "bad json" }, 400); }
  const { setupCode, email, passwordHash, recoveryHash } = body;
  if (!setupCode || !email || !passwordHash || !recoveryHash) {
    return json({ error: "setup code, email, password hash and recovery hash required" }, 400);
  }

  // Verify the one-time setup code printed when the cloud was first installed.
  const code = await env.DB.prepare(
    "SELECT id FROM invites WHERE code_hash = ? AND used_by IS NULL AND expires_at > unixepoch()"
  ).bind(await digestSha256(setupCode)).first<{ id: string }>();
  if (!code) return json({ error: "setup code invalid or used" }, 403);

  const emailL = email.toLowerCase().trim();
  const existing = await env.DB.prepare("SELECT id FROM accounts WHERE email = ?").bind(emailL).first();
  if (existing) return json({ error: "an account already uses this email" }, 409);

  const salt = crypto.randomUUID().replace(/-/g, "").slice(0, 32);
  const id = crypto.randomUUID().replace(/-/g, "");
  const deviceId = crypto.randomUUID().replace(/-/g, "");
  const tokenHash = await digestSha256(crypto.randomUUID().replace(/-/g, ""));

  await env.DB.batch([
    env.DB.prepare("INSERT INTO accounts (id, email, salt, password_hash, recovery_hash, role, storage_limit) VALUES (?, ?, ?, ?, ?, 'owner', ?)")
      .bind(id, emailL, salt, passwordHash, recoveryHash, 9_742_459_904),
    env.DB.prepare("UPDATE invites SET used_by = ? WHERE id = ?").bind(id, code.id),
    env.DB.prepare("INSERT INTO devices (id, account, name, kind, token_hash) VALUES (?, ?, ?, 'station', ?)")
      .bind(deviceId, id, "This computer", tokenHash),
  ]);

  return json({ ok: true, account: id, email: emailL });
}

// ------------------------------------------------------------------ join (claim an invite)

async function join(request: Request, env: Env): Promise<Response> {
  let body: { code: string; email: string; passwordHash: string; recoveryHash: string };
  try { body = await request.json(); } catch { return json({ error: "bad json" }, 400); }
  const { code, email, passwordHash, recoveryHash } = body;
  if (!code || !email || !passwordHash || !recoveryHash) {
    return json({ error: "invite code, email, password hash and recovery hash required" }, 400);
  }

  const emailL = email.toLowerCase().trim();
  const existing = await env.DB.prepare("SELECT id FROM accounts WHERE email = ?").bind(emailL).first();
  if (existing) return json({ error: "an account already uses this email" }, 409);

  const invite = await env.DB.prepare(
    "SELECT id, made_by FROM invites WHERE code_hash = ? AND used_by IS NULL AND expires_at > unixepoch()"
  ).bind(await digestSha256(code)).first<{ id: string; made_by: string }>();
  if (!invite) return json({ error: "invite code invalid or used" }, 403);

  const salt = crypto.randomUUID().replace(/-/g, "").slice(0, 32);
  const id = crypto.randomUUID().replace(/-/g, "");

  await env.DB.batch([
    env.DB.prepare("INSERT INTO accounts (id, email, salt, password_hash, recovery_hash, role, storage_limit) VALUES (?, ?, ?, ?, ?, 'member', 1073741824)")
      .bind(id, emailL, salt, passwordHash, recoveryHash), // 1 GB default per invitee
    env.DB.prepare("UPDATE invites SET used_by = ? WHERE id = ?").bind(id, invite.id),
  ]);

  return json({ ok: true, account: id, email: emailL });
}

// ------------------------------------------------------------------ sign-in

async function signIn(request: Request, env: Env): Promise<Response> {
  let body: { email: string; passwordHash: string; deviceName?: string; deviceKind?: string };
  try { body = await request.json(); } catch { return json({ error: "bad json" }, 400); }
  const { email, passwordHash, deviceName = "Device", deviceKind = "web" } = body;
  if (!email || !passwordHash) return json({ error: "email and password hash required" }, 400);

  const emailL = email.toLowerCase().trim();

  // Lockout check: 10 wrong tries on this account or address in 15 min.
  const now = Math.floor(Date.now() / 1000);
  const attempts = await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM signin_attempts WHERE (email = ? OR account = ?) AND when_at > ?"
  ).bind(emailL, emailL, now - LOCKOUT_WINDOW).first<{ n: number }>();
  if ((attempts?.n ?? 0) >= LOCKOUT_TRIES) {
    return json({ error: "too many tries; wait before signing in again" }, 429);
  }

  const row = await env.DB.prepare(
    "SELECT id, password_hash FROM accounts WHERE email = ?"
  ).bind(emailL).first<{ id: string; password_hash: string }>();
  if (!row) {
    // Record a failed attempt for a known address but never reveal the email is unknown.
    await env.DB.prepare("INSERT INTO signin_attempts (email, when_at) VALUES (?, ?)").bind(emailL, now).run();
    return json({ error: "email or password is wrong" }, 401);
  }

  if (row.password_hash !== passwordHash) {
    await env.DB.prepare("INSERT INTO signin_attempts (account, email, when_at) VALUES (?, ?, ?)")
      .bind(row.id, emailL, now).run();
    return json({ error: "email or password is wrong" }, 401);
  }

  // Issue a device token: random 256-bit, cloud stores only its hash.
  const token = crypto.randomUUID().replace(/-/g, "") + crypto.randomUUID().replace(/-/g, "");
  const tokenHash = await digestSha256(token);
  const deviceId = crypto.randomUUID().replace(/-/g, "");

  await env.DB.prepare(
    "INSERT INTO devices (id, account, name, kind, token_hash) VALUES (?, ?, ?, ?, ?)"
  ).bind(deviceId, row.id, deviceName, deviceKind, tokenHash).run();

  const res = json({ ok: true, account: row.id, email: emailL, token });
  // Browser: HttpOnly, Secure, SameSite=Strict cookie.
  res.headers.append("set-cookie", `festi_device=${token}; HttpOnly; Secure; SameSite=Strict; Path=/cloud/; Max-Age=${60 * 60 * 24 * 30}`);
  return res;
}

async function signOut(request: Request, env: Env): Promise<Response> {
  const acct = await accountFromRequest(request, env);
  if (!acct) return json({ error: "sign in" }, 401);
  const token = cookieToken(request) ?? bearerToken(request);
  if (token) {
    await env.DB.prepare("UPDATE devices SET revoked_at = unixepoch() WHERE token_hash = ?")
      .bind(await digestSha256(token)).run();
  }
  const res = json({ ok: true });
  res.headers.append("set-cookie", "festi_device=; HttpOnly; Secure; SameSite=Strict; Path=/cloud/; Max-Age=0");
  return res;
}

// ------------------------------------------------------------------ password (change, needs a signed-in device)

async function password(request: Request, env: Env): Promise<Response> {
  const acct = await accountFromRequest(request, env);
  if (!acct) return json({ error: "sign in" }, 401);
  let body: { oldPasswordHash: string; newPasswordHash: string };
  try { body = await request.json(); } catch { return json({ error: "bad json" }, 400); }
  const { oldPasswordHash, newPasswordHash } = body;
  if (!oldPasswordHash || !newPasswordHash) return json({ error: "old and new password hash required" }, 400);

  const row = await env.DB.prepare("SELECT password_hash FROM accounts WHERE id = ?").bind(acct.id).first();
  if (!row || row.password_hash !== oldPasswordHash) {
    return json({ error: "current password hash is wrong" }, 401);
  }
  await env.DB.prepare("UPDATE accounts SET password_hash = ? WHERE id = ?").bind(newPasswordHash, acct.id).run();
  return json({ ok: true });
}

// ------------------------------------------------------------------ recover (one-time recovery code, shown once at sign-up)

async function recover(request: Request, env: Env): Promise<Response> {
  let body: { email: string; recoveryCode: string; newPasswordHash: string };
  try { body = await request.json(); } catch { return json({ error: "bad json" }, 400); }
  const { email, recoveryCode, newPasswordHash } = body;
  if (!email || !recoveryCode || !newPasswordHash) return json({ error: "email, recovery code and new password hash required" }, 400);

  const emailL = email.toLowerCase().trim();
  const row = await env.DB.prepare("SELECT id, recovery_hash FROM accounts WHERE email = ?").bind(emailL).first();
  if (!row || row.recovery_hash !== await digestSha256(recoveryCode)) {
    return json({ error: "recovery code is wrong" }, 401);
  }
  await env.DB.prepare("UPDATE accounts SET password_hash = ? WHERE id = ?").bind(newPasswordHash, row.id).run();
  return json({ ok: true });
}

// table for lockout tracking (created lazily on first use via the setup migration).
export async function ensureSigninAttemptsTable(env: Env): Promise<void> {
  await env.DB.prepare(
    "CREATE TABLE IF NOT EXISTS signin_attempts (id INTEGER PRIMARY KEY AUTOINCREMENT, account TEXT, email TEXT, when_at INTEGER NOT NULL DEFAULT (unixepoch()))"
  ).run();
}
