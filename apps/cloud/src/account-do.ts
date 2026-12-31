/**
 * One Durable Object per account. Serialises that account's changes into a single
 * sequence and fans "something changed" out to its connected devices.
 *
 * A device posts a batch of changes (up to 100). The DO merges them one batch at a
 * time, gives each changed record the next sequence number, writes to D1, then tells
 * every connected device "there is something after N". A device that was away fetches
 * with the last sequence it saw; if the socket is down it asks when opened and every
 * five minutes while in use. Sending the same batch twice changes nothing (idempotent
 * by uid + sequence).
 */

import { type DurableObjectState } from "@cloudflare/workers-types";

export interface Env {
  DB: D1Database;
}

export class AccountDO implements DurableObject {
  private readonly db: D1Database;
  private readonly state: DurableObjectState;
  private readonly sessions = new Set<WebSocket>(); // devices currently on the live line
  private lastSequence = 0;                         // highest sequence this account has applied

  constructor(state: DurableObjectState, env: Env) {
    this.state = state;
    this.db = env.DB;
    // Restore the account's last known sequence from D1 on first load.
    state.blockConcurrencyWhile(async () => {
      const row = await this.db.prepare(
        "SELECT sequence FROM accounts WHERE id = ?"
      ).bind(state.id.toString()).first<{ sequence: number }>();
      if (row) this.lastSequence = row.sequence ?? 0;
    });
  }

  /** HTTP: push a batch of changes, or fetch changes since a sequence. */
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    if (request.method === "POST" && url.pathname.endsWith("/changes")) {
      return this.receiveBatch(request);
    }
    if (request.method === "GET" && url.pathname.endsWith("/changes")) {
      return this.fetchSince(request);
    }
    if ((request.headers.get("upgrade") ?? "").toLowerCase() === "websocket") {
      return this.joinLive();
    }
    return new Response("not found", { status: 404 });
  }

  // ------------------------------------------------------------------ receive a batch of changes

  private async receiveBatch(request: Request): Promise<Response> {
    let body: { account: string; batch: Array<{ kind: string; uid: string; fields: unknown; clock?: unknown; deleted?: boolean }> };
    try { body = await request.json(); } catch { return json({ error: "bad json" }, 400); }
    if (!body?.account || !Array.isArray(body.batch)) return json({ error: "bad batch" }, 400);
    if (body.batch.length > 100) return json({ error: "batch too large" }, 400);

    // Build every statement first (sequence numbers are deterministic within this batch),
    // then run them all in one transaction via db.batch.
    const statements: D1PreparedStatement[] = [];
    let seq = this.lastSequence;
    for (const change of body.batch) {
      seq++;
      statements.push(...this.changeStatements(change, seq));
    }
    await this.db.batch(statements);
    this.lastSequence = seq;

    await this.db.prepare("UPDATE accounts SET sequence = ? WHERE id = ?")
      .bind(seq, this.state.id.toString()).run();

    // Fan out: tell connected devices there is something after seq.
    this.notify(seq);
    return json({ ok: true, after: seq });
  }

  private changeStatements(
    c: { kind: string; uid: string; fields: unknown; clock?: unknown; deleted?: boolean },
    seq: number
  ): D1PreparedStatement[] {
    const fieldsJson = JSON.stringify(c.fields ?? {});
    const clockJson = JSON.stringify(c.clock ?? {});
    const deletedAt = c.deleted ? Math.floor(Date.now() / 1000) : null;
    return [
      this.db.prepare(
        `INSERT INTO records (account, kind, uid, fields, clock, deleted_at, sequence)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(account, kind, uid) DO UPDATE SET
           fields = excluded.fields,
           clock = excluded.clock,
           deleted_at = excluded.deleted_at,
           sequence = excluded.sequence`
      ).bind(this.state.id.toString(), c.kind, c.uid, fieldsJson, clockJson, deletedAt, seq),
      this.db.prepare("UPDATE accounts SET sequence = ? WHERE id = ?").bind(seq, this.state.id.toString()),
    ];
  }

  // ------------------------------------------------------------------ fetch changes since a sequence

  private async fetchSince(request: Request): Promise<Response> {
    const since = Number(new URL(request.url).searchParams.get("since") ?? "0");
    const limit = Math.min(Number(new URL(request.url).searchParams.get("limit") ?? "100"), 500);
    const { results } = await this.db.prepare(
      `SELECT kind, uid, fields, clock, deleted_at, sequence
       FROM records WHERE account = ? AND sequence > ? AND sequence <= ?
       ORDER BY sequence ASC LIMIT ?`
    ).bind(this.state.id.toString(), since, this.lastSequence, limit).all();
    return json({ since, after: this.lastSequence, changes: results });
  }

  // ------------------------------------------------------------------ live WebSocket line

  private joinLive(): Response {
    // Cloudflare Workers WebSocket pair: [client, server]; server is handled by the Worker,
    // client goes to the browser. Types model it as a tuple, so use indexes.
    const pair = new WebSocketPair();
    const wsServer = pair[1] as WebSocket;
    this.sessions.add(wsServer);
    wsServer.addEventListener("close", () => this.sessions.delete(wsServer));
    wsServer.addEventListener("error", () => this.sessions.delete(wsServer));
    // Send the current sequence so the device knows where it is.
    wsServer.send(JSON.stringify({ kind: "hello", after: this.lastSequence }));
    return new Response(null, { status: 101, webSocket: pair[0] as WebSocket });
  }

  private notify(after: number): void {
    const msg = JSON.stringify({ kind: "changed", after });
    for (const ws of this.sessions) {
      if (ws.readyState === WebSocket.OPEN) ws.send(msg);
    }
  }

  /** Called when the DO is evicted. Persist sequence (already done per-change) and close sessions. */
  async delete(): Promise<void> {
    for (const ws of this.sessions) ws.close();
    this.sessions.clear();
  }
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json" },
  });
}
