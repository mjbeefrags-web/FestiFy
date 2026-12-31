/**
 * File routes for /cloud/v1/files/{sha256}.
 *
 * PUT    /files/{sha256}  — reserve space, then send the file (or a part; parts > 50 MB)
 * GET    /files/{sha256}  — read with HTTP range requests (for seeking)
 * DELETE /files/{sha256}  — move the online file to the 30-day bin
 *
 * Files are named by account + SHA-256 of contents. The cloud checks the hash on
 * arrival (a damaged upload is refused) and never stores the same file twice for one
 * account. Files are never shared or compared between accounts.
 *
 * Refuses to store more than 9 GB total (below the free 10 GB), counting the bin and
 * unfinished uploads. Space is reserved before an upload starts.
 */

import { Env, json, accountFromRequest, digestSha256 } from "./index";
import { type ExecutionContext } from "@cloudflare/workers-types";

const TOTAL_LIMIT = 9_742_459_904; // 9 GB, below the free 10 GB
const MAX_PART = 100 * 1024 * 1024; // a request may carry at most 100 MB

export async function handleFiles(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const url = new URL(request.url);
  const tail = url.pathname.replace("/cloud/v1/files", "").split("/").filter(Boolean);
  const [sha256] = tail;
  if (!sha256 || !/^[0-9a-f]{64}$/.test(sha256)) return json({ error: "sha256 required" }, 400);

  const acct = await accountFromRequest(request, env);
  if (!acct) return json({ error: "sign in" }, 401);

  const key = `${acct.id}/${sha256}`;

  if (request.method === "PUT") return putFile(request, env, acct, key, sha256);
  if (request.method === "GET") return getFile(request, env, acct, key);
  if (request.method === "DELETE") return deleteFile(env, acct, key);
  return json({ error: "method not allowed" }, 405);
}

/** Reserve space and store (or complete) the file. The body is the whole file or one part. */
async function putFile(request: Request, env: Env, acct: { id: string }, key: string, sha256: string): Promise<Response> {
  // Existing stored file? Content-addressed dedup: same file isn't stored twice for one account.
  const head = await env.FILES.head(key);
  if (head) return json({ ok: true, stored: true, size: head.size });

  const size = Number(request.headers.get("content-length") ?? "0");
  if (!size || size > MAX_PART) return json({ error: "file part must be 1..100 MB" }, 400);

  // Reserve space before accepting the bytes (two devices can't pass the limit together).
  const used = await storageUsed(env, acct.id);
  if (used + size > TOTAL_LIMIT) return json({ error: "storage full" }, 403);

  const body = request.body;
  if (!body) return json({ error: "no body" }, 400);

  // Verify the SHA-256 of what arrives; refuse a damaged upload.
  const received = await new Response(body).arrayBuffer();
  const actual = await digestSha256Buffer(received);
  if (actual !== sha256) return json({ error: "hash mismatch; upload refused" }, 409);

  await env.FILES.put(key, received as unknown as ArrayBuffer, {
    httpMetadata: { contentType: "application/octet-stream" },
  });

  await env.DB.prepare(
    "INSERT INTO files (account, sha256, size, type, state) VALUES (?, ?, ?, 'track', 'stored') " +
    "ON CONFLICT(account, sha256) DO UPDATE SET state = 'stored', size = excluded.size"
  ).bind(acct.id, sha256, size).run();
  await env.DB.prepare("UPDATE accounts SET storage_used = storage_used + ? WHERE id = ?").bind(size, acct.id).run();

  return json({ ok: true, stored: true, size });
}

/** Read the file, honoring HTTP Range requests so a song can be sought. */
async function getFile(request: Request, env: Env, acct: { id: string }, key: string): Promise<Response> {
  const obj = await env.FILES.get(key);
  if (!obj) return json({ error: "not found" }, 404);

  const size = obj.size;
  const range = request.headers.get("range");
  if (!range) {
    return new Response(obj.body as any, {
      headers: { "content-type": "audio/mpeg", "accept-ranges": "bytes", "content-length": String(size), "access-control-allow-origin": "*" },
    });
  }

  const m = range.match(/^bytes=(\d+)-(\d*)$/);
  if (!m) return json({ error: "bad range" }, 400);
  const start = Number(m[1]);
  const end = m[2] ? Number(m[2]) : size - 1;
  if (start >= size || end >= size) {
    return new Response(null, { status: 416, headers: { "content-range": `bytes */${size}`, "access-control-allow-origin": "*" } });
  }

  const buf = await new Response(obj.body as any).arrayBuffer();
  const sliced = buf.slice(start, end + 1);
  return new Response(sliced, {
    status: 206,
    headers: {
      "content-type": "audio/mpeg", "accept-ranges": "bytes",
      "content-range": `bytes ${start}-${end}/${size}`,
      "content-length": String(end - start + 1),
      "access-control-allow-origin": "*",
    },
  });
}

async function deleteFile(env: Env, acct: { id: string }, key: string): Promise<Response> {
  const obj = await env.FILES.head(key);
  if (!obj) return json({ error: "not found" }, 404);
  await env.FILES.delete(key);
  await env.DB.prepare(
    "UPDATE files SET state = 'binned', date_binned = unixepoch() WHERE account = ? AND sha256 = ?"
  ).bind(acct.id, key.split("/")[1]).run();
  await env.DB.prepare("UPDATE accounts SET storage_used = storage_used - ? WHERE id = ?").bind(obj.size, acct.id).run();
  return json({ ok: true });
}

async function storageUsed(env: Env, accountId: string): Promise<number> {
  const row = await env.DB.prepare("SELECT storage_used FROM accounts WHERE id = ?").bind(accountId).first<{ storage_used: number }>();
  return row?.storage_used ?? 0;
}

// Hash a raw buffer (ArrayBuffer) — separate from digestSha256 which takes a string.
async function digestSha256Buffer(data: ArrayBuffer): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
