/**
 * "Save that": the last fifteen seconds, always. Two tapes run at once, the second started fifteen seconds after the
 * first, so when you ask there is one with at least that much on it; nothing is ever sent anywhere, and what nobody asks
 * for is thrown away. The browser does the recording itself.
 */
/** Seconds you can count on. */
export const LONG = 15;
const W = 720, H = 1280, FPS = 30;

export interface Tape { /** Finish it and hand it over. */ stop(): Promise<Blob>; /** Never mind. */ drop(): void }

/** The upright piece out of the middle of a screen of any shape. */
export function slice(w: number, h: number): { x: number; y: number; w: number; h: number } {
  const wide = w / h > W / H, sw = wide ? (h * W) / H : w, sh = wide ? h : (w * H) / W; return { x: (w - sw) / 2, y: (h - sh) / 2, w: sw, h: sh };
}

/** Which tapes are running, and for how long each has. */
export class Keep {
  private tapes: { tape: Tape; age: number }[] = []; private gone = false;
  constructor(private start: () => Tape) {}
  /** Seconds on the longest one. */
  get has(): number { return this.tapes[0]?.age ?? 0; }
  tick(dt: number): void {
    if (this.gone) return; for (const x of this.tapes) x.age += dt;
    if (!this.tapes.length || (this.tapes.length === 1 && this.tapes[0].age >= LONG)) this.tapes.push({ tape: this.start(), age: 0 });
    if (this.tapes[0].age >= LONG * 2) this.tapes.shift()!.tape.drop(); // the other one has fifteen by now
  }
  async save(): Promise<Blob | null> { const x = this.tapes.shift(); return x ? x.tape.stop() : null; }
  dispose(): void { this.gone = true; for (const x of this.tapes.splice(0)) x.tape.drop(); }
}

const KINDS = ["video/mp4;codecs=avc1.4d0028,mp4a.40.2", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm"];

/** The real thing: watches a canvas and listens to the music. null when this browser can't. */
export class Recorder {
  private keep: Keep; private g: CanvasRenderingContext2D; private stream: MediaStream; private since = 1; readonly kind: string;
  private constructor(private from: HTMLCanvasElement, to: HTMLCanvasElement, kind: string, private hush: () => void, sound: MediaStream | null) {
    this.kind = kind; this.g = to.getContext("2d", { alpha: false, desynchronized: true })!; this.stream = to.captureStream(FPS); for (const track of sound?.getAudioTracks() ?? []) this.stream.addTrack(track);
    this.keep = new Keep(() => {
      const bits: Blob[] = [], r = new MediaRecorder(this.stream, { mimeType: kind, videoBitsPerSecond: 7_000_000, audioBitsPerSecond: 192_000 }); let wanted = true; r.ondataavailable = (e) => { if (wanted && e.data.size) bits.push(e.data); }; r.start(1000);
      return { stop: () => new Promise((done) => { const end = () => done(new Blob(bits, { type: kind.split(";")[0] })); if (r.state === "inactive") end(); else { r.onstop = end; r.stop(); } }), drop: () => { wanted = false; bits.length = 0; if (r.state !== "inactive") r.stop(); } };
    });
  }
  static open(from: HTMLCanvasElement, tap: () => { stream: MediaStream; close(): void } | null): Recorder | null {
    if (typeof MediaRecorder === "undefined" || !from.captureStream) return null; const kind = KINDS.find((k) => MediaRecorder.isTypeSupported(k)); if (!kind) return null;
    const to = document.createElement("canvas"); to.width = W; to.height = H; const sound = tap(); try { return new Recorder(from, to, kind, () => sound?.close(), sound?.stream ?? null); } catch (e) { sound?.close(); console.warn("Nothing to record with here.", e); return null; }
  }
  /** Straight after the picture was drawn, while it is still there to be copied. */
  frame(dt: number): void {
    this.since += dt; if (this.since < 1 / FPS - 0.002) return; const step = this.since; this.since = 0;
    const s = slice(this.from.width, this.from.height), g = this.g; g.drawImage(this.from, s.x, s.y, s.w, s.h, 0, 0, W, H);
    g.font = "900 34px system-ui, sans-serif"; g.textAlign = "center"; g.fillStyle = "rgb(0 0 0 / .35)"; g.fillText("festi", W / 2 + 1, H - 46); g.fillStyle = "rgb(255 255 255 / .85)"; g.fillText("festi", W / 2, H - 48);
    try { this.keep.tick(Math.min(step, 0.5)); } catch (e) { console.warn("The recorder stopped.", e); this.dispose(); }
  }
  get has(): number { return this.keep.has; }
  /** The last fifteen seconds (up to thirty) as a film of its own. */
  async save(name: string): Promise<{ blob: Blob; file: string } | null> { const blob = await this.keep.save(); return blob?.size ? { blob, file: `Festi - ${name.replace(/[\\/:*?"<>|]+/g, " ").trim().slice(0, 80) || "the festival"}.${this.kind.includes("mp4") ? "mp4" : "webm"}` } : null; }
  dispose(): void { this.keep.dispose(); for (const t of this.stream.getVideoTracks()) t.stop(); this.hush(); }
}
