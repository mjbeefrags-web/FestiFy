/** Dream lab: a page of its own to build worlds on (dream-lab.html, dev only). ?song=key&t=seconds&next=key&still=1 */
import type { ShowScript } from "../festival/analysis/analyze";
import { parseLrc } from "../player/lyrics";
import "../styles/fonts.css";
import { Journey } from "./draw/journey";
import { RODEO } from "./rodeo";

const q = new URLSearchParams(location.search), canvas = document.querySelector<HTMLCanvasElement>("canvas")!, say = document.querySelector<HTMLElement>("#say")!;
const at = Math.max(0, RODEO.findIndex((t) => t.key === (q.get("song") ?? "pornography"))), state = { i: at, t: Number(q.get("t") ?? 0), playing: q.get("still") === null, n: 0 };
const scripts = async (key: string): Promise<ShowScript | null> => { try { const r = await fetch(`/api/dream-scripts/${key}.json`); return r.ok ? ((await r.json()) as ShowScript) : null; } catch { return null; } };
const j = new Journey(canvas, { phone: q.has("phone"), gentle: q.has("gentle"), photosafe: !q.has("fast"), clean: !q.has("adult"), ratio: Number(q.get("ratio") ?? 1), script: scripts, words: async (key) => { if (q.has("mute")) return null; const r = await fetch(`/api/dream-words/${key}.json`); return r.ok ? parseLrc(((await r.json()) as { synced?: string }).synced ?? "") : null; } });
const fit = () => j.size(innerWidth, innerHeight); fit(); addEventListener("resize", fit); void j.art(q.get("art"));
let last = performance.now(), frames = 0, since = last;
const one = (dt: number) => { const tr = RODEO[state.i], next = RODEO[(state.i + 1) % RODEO.length]; if (state.playing) { state.t += dt; if (state.t >= tr.duration) { state.t = 0; state.i = (state.i + 1) % RODEO.length; state.n++; } } j.frame({ id: `${state.i}.${state.n}`, key: RODEO[state.i].key, next: next.key, time: state.t, duration: RODEO[state.i].duration, early: 0, playing: state.playing, rate: 1 }, dt); };
const loop = (now: number) => { requestAnimationFrame(loop); const dt = Math.min(.1, (now - last) / 1000); last = now; one(dt); frames++; if (now - since > 500) { say.textContent = `${RODEO[state.i].title} ${state.t.toFixed(1)} · ${j.now.name} · ${(frames * 1000 / (now - since)).toFixed(0)} fps · ${j.now.calls} draws · ${(j.now.tris / 1000).toFixed(0)}k`; frames = 0; since = now; } };
requestAnimationFrame(loop); addEventListener("pointermove", (e) => j.turn(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1));
/** For looking at one moment from a script: goes there and says when it has been drawn. */
Object.assign(window, { j, state, go: async (song: string, t: number, playing = false) => { state.i = RODEO.findIndex((x) => x.key === song); state.t = t; state.playing = playing; state.n++; await (await j.prepare(song)).said; for (let i = 0; i < 6; i++) one(.5); j.turn(0, 0); return j.now; }, one });
/** Many moments on one page: [["song", seconds], ...]. */
Object.assign(window, { sheet: async (list: [string, number][], across = 3) => {
  document.querySelector("#sheet")?.remove(); const o = document.createElement("canvas"), W = 1536, w = Math.floor(W / across), h = Math.floor(w * innerHeight / innerWidth), g = o.getContext("2d")!; o.id = "sheet"; o.width = W; o.height = h * Math.ceil(list.length / across); o.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;object-fit:contain;background:#000;z-index:5"; const was = state.playing, out: string[] = [];
  for (const [n, [song, t]] of list.entries()) { state.i = RODEO.findIndex((x) => x.key === song); state.t = t; state.playing = false; state.n++; await (await j.prepare(song)).said; for (let i = 0; i < 6; i++) one(.5); one(.016); const x = n % across * w, y = Math.floor(n / across) * h; g.drawImage(canvas, x, y, w, h); g.fillStyle = "#fff"; g.font = "600 13px monospace"; g.fillText(`${song} ${t}`, x + 8, y + 16); out.push(`${song} ${t}: ${j.now.calls} draws ${(j.now.tris / 1000).toFixed(0)}k`); }
  document.body.append(o); state.playing = was; return out; } });
/** The fall out of each of these songs, as it goes: pictures across, songs down. `enter`: the way in through the cover instead. */
Object.assign(window, { falls: async (keys: string[], when = [-17, -7, -2.5, .4, 2, 4]) => {
  document.querySelector("#sheet")?.remove(); const o = document.createElement("canvas"), W = 1536, w = Math.floor(W / when.length), h = Math.floor(w * innerHeight / innerWidth), g = o.getContext("2d")!; o.id = "sheet"; o.width = W; o.height = h * keys.length; o.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;object-fit:contain;background:#000;z-index:5"; state.playing = false;
  for (const [row, key] of keys.entries()) { state.i = RODEO.findIndex((x) => x.key === key); state.n++; const D = RODEO[state.i].duration, next = RODEO[(state.i + 1) % RODEO.length].key; await j.prepare(key); await j.prepare(next); state.t = D - 40; one(.5); await j.prepare(next); let t = -40;
    for (const [col, to] of when.entries()) { while (t < to) { t = Math.min(to, t + .25); if (t >= 0 && RODEO[state.i].key === key) { state.i = (state.i + 1) % RODEO.length; state.n++; } state.t = t < 0 ? D + t : t; one(.1); } g.drawImage(canvas, col * w, row * h, w, h); } }
  document.body.append(o); return "done"; },
  way: async (key: string, t: number, when = [.2, 1.5, 3, 4.2, 5.4, 6.4]) => { document.querySelector("#sheet")?.remove(); const o = document.createElement("canvas"), W = 1536, w = 512, h = Math.floor(w * innerHeight / innerWidth), g = o.getContext("2d")!; o.id = "sheet"; o.width = W; o.height = h * Math.ceil(when.length / 3); o.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;object-fit:contain;background:#000;z-index:5"; state.i = RODEO.findIndex((x) => x.key === key); state.t = t; state.playing = false; state.n++; await j.prepare(key); j.enter(.6); let x = 0; for (const [n, to] of when.entries()) { while (x < to) { x += .05; one(.05); } g.drawImage(canvas, n % 3 * w, Math.floor(n / 3) * h, w, h); } document.body.append(o); return j.now; },
  /** Keeps a picture of each, in the scratch folder of whoever runs this. */
  still: async (song: string, t: number) => { state.i = RODEO.findIndex((x) => x.key === song); state.t = t; state.playing = false; state.n++; await (await j.prepare(song)).said; for (let i = 0; i < 6; i++) one(.5); one(.016); const b = await new Promise<Blob | null>((r) => { one(.016); canvas.toBlob(r, "image/webp", .8); }); await fetch(`/api/dream-still/${song}.webp`, { method: "PUT", body: b }); return b?.size; } });
/** The same, kept as a file by whoever runs this: `film("name", [["song", seconds], ...], across, width)`. */
Object.assign(window, { film: async (name: string, list: [string, number][], across = 3, W = 1800) => {
  const o = document.createElement("canvas"), w = Math.floor(W / across), h = Math.floor(w * innerHeight / innerWidth), g = o.getContext("2d")!, info: string[] = []; o.width = W; o.height = h * Math.ceil(list.length / across); state.playing = false;
  for (const [n, [song, t]] of list.entries()) { state.i = RODEO.findIndex((x) => x.key === song); state.t = t; state.n++; await (await j.prepare(song)).said; for (let i = 0; i < 24; i++) { state.t = Math.max(0, t - (23 - i) / 30); one(1 / 30); } const x = n % across * w, y = Math.floor(n / across) * h; g.imageSmoothingQuality = "high"; g.drawImage(canvas, x, y, w, h); g.fillStyle = "#fff"; g.font = "600 15px monospace"; g.fillText(`${t}`, x + 8, y + 18); info.push(`${t}: ${j.now.name}, ${j.now.calls} draws, ${(j.now.tris / 1000).toFixed(0)}k`); }
  const b = await new Promise<Blob | null>((r) => { o.toBlob(r, "image/webp", .9); }); await fetch(`/api/dream-still/${name}.webp`, { method: "PUT", body: b }); return info; } });
/**
 * How much of the picture flashes more than three times in a second, at its worst, over every second from A to B: by brightness, and by red,
 * as WCAG 2.3.1 counts them. A quarter of the picture is the line. `add` is every moment over a twentieth.
 */
Object.assign(window, { meter: async (song: string, A = 0, B = 1e9) => {
  state.i = RODEO.findIndex((x) => x.key === song); B = Math.min(B, RODEO[state.i].duration - 1); state.t = A; state.playing = false; state.n++; await (await j.prepare(song)).said; for (let i = 0; i < 6; i++) one(.5);
  const W = 32, H = 18, N = W * H, F = 30, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d", { willReadFrequently: true })!, lin = Float32Array.from({ length: 256 }, (_, i) => { const v = i / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
  /* every pixel counts: halved and halved again, never sampled */ const halves = [256, 128, 64].map((w) => { const o = document.createElement("canvas"); o.width = w; o.height = w * 9 / 16; return o.getContext("2d", { willReadFrequently: true })!; }), small = () => { let from: HTMLCanvasElement = canvas; for (const x of [...halves, g]) { x.imageSmoothingQuality = "high"; x.drawImage(from, 0, 0, x.canvas.width, x.canvas.height); from = x.canvas; } };
  const kinds = ["light", "red"].map(() => ({ ext: new Float32Array(N).fill(-1), hot: new Uint8Array(N), dir: new Int8Array(N), ev: Array.from({ length: N }, () => [] as number[]), worst: 0, at: 0, add: [] as string[] }));
  for (let k = 0; k < (B - A) * F; k++) {
    state.t = A + k / F; one(1 / F); small(); const d = g.getImageData(0, 0, W, H).data;
    for (const [q2, m] of kinds.entries()) {
      let over = 0; for (let i = 0; i < N; i++) {
        const r = lin[d[i * 4]], gr = lin[d[i * 4 + 1]], b = lin[d[i * 4 + 2]], sat = r + gr + b > .02 && r / (r + gr + b) >= .8 ? 1 : 0, x = q2 ? Math.max(0, r - gr - b) * 320 : .2126 * r + .7152 * gr + .0722 * b, step = q2 ? 20 : .1, e = m.ev[i];
        if (m.ext[i] < 0) { m.ext[i] = x; m.hot[i] = sat; } else if ((m.dir[i] === 1 && x > m.ext[i]) || (m.dir[i] === -1 && x < m.ext[i])) { m.ext[i] = x; m.hot[i] = sat; } else if (Math.abs(x - m.ext[i]) >= step && (q2 ? sat || m.hot[i] : Math.min(x, m.ext[i]) < .8)) { m.dir[i] = x > m.ext[i] ? 1 : -1; m.ext[i] = x; m.hot[i] = sat; e.push(k); }
        while (e.length && e[0] < k - F) e.shift(); if (e.length >= 7) over++;
      }
      const f = over / N; if (f > m.worst) { m.worst = f; m.at = state.t; } if (f > .05) { const s = state.t.toFixed(0); if (!m.add.at(-1)?.startsWith(s + ":")) m.add.push(`${s}:${f.toFixed(2)}`); }
    }
    if (k % 60 === 0) await new Promise((r) => { /* a timer would be held back while the tab is hidden */ const c2 = new MessageChannel(); c2.port1.onmessage = r; c2.port2.postMessage(0); });
  }
  return { song, light: +kinds[0].worst.toFixed(3), at: +kinds[0].at.toFixed(1), lights: kinds[0].add.join(" "), red: +kinds[1].worst.toFixed(3), redAt: +kinds[1].at.toFixed(1), reds: kinds[1].add.join(" ") };
} });
