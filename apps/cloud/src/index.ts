/**
 * Festi cloud — one TypeScript Worker.
 *
 * /cloud/v1/* routes: auth (setup, join, salt, sign-in, sign-out, password, recover),
 * devices, invites, link codes, changes (send/fetch since), live (WebSocket),
 * files/{sha256} (reserve/send/read), bin, usage, export, account.
 *
 * D1 keeps accounts/devices/library data; R2 keeps song files and covers; one Durable
 * Object per account puts that account's changes in order and fans out to its devices.
 * The Worker also serves the web app at the same address.
 *
 * Developed locally with `wrangler dev` (D1/DO/R2 emulation) — no Cloudflare account
 * needed until the owner plugs in real bindings (wrangler.jsonc).
 */

import { AccountDO } from "./account-do";
import { handleAuth } from "./auth";
import { handleDevices } from "./devices";
import { handleSync } from "./sync";
import { handleFiles } from "./files";
import { handleBin } from "./bin";
import { handleUsage } from "./usage";
import { handleExport } from "./export";
import { handleAccount } from "./account";
import { handleInvites } from "./invites";
import { handleLink } from "./link";

export interface Env {
  DB: D1Database;
  FILES: R2Bucket;
  ACCOUNT_DO: DurableObjectNamespace;
}

const API = "/cloud/v1";

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    // CORS preflight.
    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
          "Access-Control-Allow-Headers": "content-type, origin",
          "Access-Control-Max-Age": "86400",
        },
      });
    }

    // API routes.
    if (path.startsWith(`${API}/`)) {
      return handleApi(request, env, ctx);
    }

    // WebSocket upgrade for the live sync line (handled by the account's Durable Object).
    if (path === `${API}/live` && (request.headers.get("upgrade") ?? "").toLowerCase() === "websocket") {
      return handleLive(request, env, ctx);
    }

    // Everything else: the web app (served by the same Worker at the cloud address).
    return serveWebApp(request, env, ctx);
  },
} satisfies ExportedHandler<Env>;

async function handleApi(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const tail = new URL(request.url).pathname.slice(API.length + 1); // after /cloud/v1/
  const [section] = tail.split("/");

  // Origin check on state-changing requests (plan section "Safety").
  if (request.method !== "GET" && request.method !== "OPTIONS") {
    const origin = request.headers.get("origin") ?? "";
    const host = request.headers.get("host") ?? "";
    if (!origin && !host) return json({ error: "missing origin" }, 400);
    if (origin && !origin.endsWith(`://${host}`) && !origin.endsWith(`.cloudflarepages.com`)) {
      return json({ error: "origin not allowed" }, 403);
    }
  }

  try {
    switch (section) {
      case "auth":   return handleAuth(request, env, ctx);
      case "devices":return handleDevices(request, env, ctx);
      case "invites":return handleInvites(request, env, ctx);
      case "link":   return handleLink(request, env, ctx);
      case "changes":return handleSync(request, env, ctx);
      case "live":   return new Response(null, { status: 405 }); // WebSocket handled above
      case "files":  return handleFiles(request, env, ctx);
      case "bin":    return handleBin(request, env, ctx);
      case "usage":  return handleUsage(request, env, ctx);
      case "export": return handleExport(request, env, ctx);
      case "account":return handleAccount(request, env, ctx);
      default:       return json({ error: "unknown route" }, 404);
    }
  } catch (err) {
    console.error("cloud api error:", err);
    return json({ error: "internal error" }, 500);
  }
}

/** Read the account from the device token (cookie or Authorization bearer). Never from the request body. */
export async function accountFromRequest(request: Request, env: Env): Promise<{ id: string; email: string } | null> {
  const token = cookieToken(request) ?? bearerToken(request);
  if (!token) return null;
  const tokenHash = await digestSha256(token);
  const { results } = await env.DB.prepare(
    "SELECT id, email FROM devices WHERE token_hash = ? AND revoked_at IS NULL"
  ).bind(tokenHash).all<{ id: string; email: string }>();
  if (!results.length) return null;
  const dev = results[0];
  await env.DB.prepare(
    "UPDATE devices SET last_seen = unixepoch() WHERE id = ?"
  ).bind(dev.id).run();
  return { id: dev.id, email: dev.email };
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

export async function digestSha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function handleLive(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  // The live WebSocket line is owned by the account's Durable Object.
  const acct = await accountFromRequest(request, env);
  if (!acct) return json({ error: "sign in" }, 401);
  const stub = env.ACCOUNT_DO.idFromName(acct.id);
  const doStub = env.ACCOUNT_DO.get(stub);
  return doStub.fetch(request);
}

function json(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json", "Access-Control-Allow-Origin": "*", ...headers },
  });
}

export { json, cookieToken, bearerToken };

async function serveWebApp(_request: Request, _env: Env, _ctx: ExecutionContext): Promise<Response> {
  // The cloud Worker serves the web app. Until the web app bundle is wired into this Worker,
  // this is a stub. The owner's cloud deployment serves the built web app from this same Worker.
  return json({ ok: true, service: "festi cloud", routes: [API] });
}

export { AccountDO };
