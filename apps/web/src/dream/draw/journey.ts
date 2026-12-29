/** The whole trip: which worlds are standing, which is on its way, and what is on the screen. It is told what the player is doing, and never asks the player for anything. */
import * as THREE from "three";
import type { ShowScript } from "../../festival/analysis/analyze";
import type { Line } from "../../player/lyrics";
import { frameGap, Sharpness } from "../../festival/sharpness";
import { Clock } from "../clock";
import { Fall, type FallState, WAKE } from "../fall";
import { trackOf } from "../match";
import type { Playing } from "../now";
import type { DreamTrack, Shape } from "../types";
import { loadWorld } from "../worlds";
import { blank, wake, wakeCues } from "../worlds/wake";
import { Kit, rnd, step, type Flock } from "./kit";
import { Live } from "./live";
import { forgetPack, lend, loadPack, type Pack } from "./pack";
import { voicesOf } from "./say";
import { calm, HAZE, soon, Stage, type Through } from "./stage";

export interface JourneyOptions { phone: boolean; gentle: boolean; photosafe: boolean; ratio: number; /** The analysis of a song in the dream, if there is one. */ script: (key: string) => Promise<ShowScript | null>; /** Its words, if the lyrics service knows them. Never kept. */ words?: (key: string) => Promise<readonly Line[] | null>; /** Cover the strong ones. */ clean?: boolean; onWorld?: (key: string | null) => void }

/** Things from the next world, adrift in this one. */
class Heralds {
  readonly kit: Kit; private flocks: [Flock, number][] = []; private n = 0;
  constructor(track: DreamTrack, def: Live["def"], pack: Pack, params: string[]) {
    this.kit = new Kit({ ...def, bends: false }, pack, params, 1); const names = [...new Set(track.entrance.heralds)].filter((n) => pack.things[n]);
    for (const n of names) { const size = pack.things[n].scale; this.flocks.push([this.kit.things(n, 8), .55 / size]); } this.n = names.length ? 11 : 0;
  }
  at(t: number, near: number, open: number, cam: THREE.PerspectiveCamera, live: Live): void {
    const u = this.kit.u, from = live.kit.u; for (const k in u) if (k !== "uEye" && k !== "uFog" && from[k]) u[k].value = from[k].value; (u.uEye.value as THREE.Vector3).copy(cam.position); u.uFog.value = .0001;
    // round and round, closer and closer, and in
    const v = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), tan = Math.tan(cam.fov * Math.PI / 360);
    for (let i = 0; i < this.n; i++) {
      const come = step(rnd(i, 1) * .5, .5 + rnd(i, 1) * .5, near), a = rnd(i, 2) * 6.283 + t * (.10 + .08 * rnd(i, 3)) * (i % 2 ? 1 : 1.3) + open * open * 9, d = 6 + rnd(i, 4) * 6, in_ = 1 - step(.12 + rnd(i, 5) * .3, .3 + rnd(i, 5) * .35, open), r = d * tan * (1.9 - .95 * come) * (.45 + .55 * in_);
      v.set(Math.cos(a) * r * Math.min(1.5, cam.aspect), Math.sin(a * .97) * r * .8, -d).applyMatrix4(cam.matrixWorld); e.set(t * (.2 + rnd(i, 6) * .3), t * (.25 + rnd(i, 7) * .3), rnd(i, 8) * 6); q.setFromEuler(e); const [f, s] = this.flocks[i % this.flocks.length]; f.putQ(v.x, v.y, v.z, come * in_ * s * (1.2 + rnd(i, 9) * 1.1), q);
    }
    for (const [f] of this.flocks) f.done();
  }
  dispose(): void { this.kit.dispose(); }
}

export class Journey {
  readonly stage: Stage; private worlds = new Map<string, Promise<Live>>(); private up = new Map<string, Live>(); private scripts = new Map<string, ShowScript>(); private fall = new Fall(); private clock = new Clock(); private sharp: Sharpness; private cover: THREE.Texture = blank(); private wakeLive!: Live;
  private heralds: { key: string; h: Heralds } | null = null; private last = { key: WAKE, t: 0, at: 0 }; private shown = WAKE; private late = 0; private entering = -1; private leaving = -1; private lookAt = { x: 0, y: 0 }; private look = { x: 0, y: 0 }; private wall = 0; private gone = false; private w = 1; private h = 1; private times = new Map<string, number>(); private saidWorld: string | null | undefined;
  /** What it last drew, for the lab and for tests. */ now: { state: FallState; t: number; name: string; calls: number; tris: number } = { state: { from: null, to: null, open: 0, near: 0 }, t: 0, name: "", calls: 0, tris: 0 };

  constructor(readonly canvas: HTMLCanvasElement, private o: JourneyOptions) { this.stage = new Stage(canvas, o.phone); this.stage.photosafe = o.photosafe; this.stage.calm = o.gentle; this.sharp = new Sharpness(o.ratio); this.makeWake(); }
  private makeWake(): void { this.wakeLive?.dispose(); this.wakeLive = new Live(WAKE, wake(this.cover), null, { cues: wakeCues, duration: 3600 }, this.o.phone ? .6 : 1); this.wakeLive.ready = true; }
  /** The album's picture, for the way in and the way out. */
  async art(url: string | null): Promise<void> {
    if (!url) return; const img = new Image(); img.crossOrigin = "anonymous"; img.src = url; try { await img.decode(); } catch { return; } if (this.gone) return;
    const t = new THREE.Texture(img); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; this.cover.dispose(); this.cover = t; this.wakeLive.kit.u.uCover.value = t;
  }
  size(w: number, h: number): void { this.w = w; this.h = h; this.stage.size(w, h, this.sharp.ratio); }
  set photosafe(v: boolean) { this.stage.photosafe = v; }
  /** Look around: -1 to 1 each way. */
  turn(x: number, y: number): void { this.lookAt.x = x; this.lookAt.y = y; }
  /** Through the cover. `fill`: how much of the screen's height it takes up now. */
  enter(fill: number): void { this.entering = 0; this.leaving = -1; this.fill = fill; }
  /** Back out to the cover. Says when it is there. */
  leave(fill: number): Promise<void> { this.leaving = 0; this.entering = -1; this.fill = fill; return new Promise((r) => { this.left = r; }); }
  private fill = .7; private left: (() => void) | null = null;

  /** Build a world while nobody is looking. */
  prepare(key: string): Promise<Live> {
    let p = this.worlds.get(key); if (p) return p; const track = trackOf(key); if (!track) return Promise.resolve(this.wakeLive);
    p = (async () => {
      const late = new Promise<null>((r) => setTimeout(() => r(null), 6000)), [def, own, script] = await Promise.all([loadWorld(track.world.assets), loadPack(track.world.assets), this.scripts.get(key) ?? Promise.race([this.o.script(key).catch(() => null), late])]); const lent = Object.entries(def.borrow ?? {}), pack = lent.length ? lend(own, await Promise.all(lent.map(async ([from, names]) => [await loadPack(from), names] as const))) : own; await soon(); if (this.gone) throw new Error("gone");
      const live = new Live(key, def, pack, { cues: track.timeline, duration: track.duration }, this.o.phone ? .5 : 1, script); live.kit.adult = !(this.o.clean ?? true); if (script) this.scripts.set(key, script); else void this.o.script(key).then((s) => { if (s && !this.gone) { this.scripts.set(key, s); live.song(s); } }).catch(() => undefined);
      live.at(0, 999, this.w / this.h, this.o.gentle, { x: 0, y: 0 }); const off = () => this.gone || !this.worlds.has(key); await soon(); await this.stage.ready(live.kit.scene, live.cam); if (!off()) await this.stage.warm(live.kit.scene, live.cam, off); if (off()) { live.dispose(); throw new Error("gone"); } live.ready = true; this.up.set(key, live); live.said = this.o.words?.(key).then((w) => { if (w?.length && !off()) return live.sing(w, voicesOf(track.world.palette), this.o.clean ?? true); }).catch(() => undefined) ?? null; return live;
    })(); this.worlds.set(key, p); p.catch(() => this.worlds.delete(key)); return p;
  }
  private drop(keep: Set<string>): void { for (const [k, l] of this.up) if (!keep.has(k)) { l.dispose(); this.up.delete(k); this.worlds.delete(k); forgetPack(trackOf(k)!.world.assets); } if (this.heralds && !keep.has(this.heralds.key)) { this.heralds.h.dispose(); this.heralds = null; } }
  private of(key: string | null): Live | null { return key === null ? null : key === WAKE ? this.wakeLive : this.up.get(key) ?? null; }

  frame(p: Playing, dt: number): void {
    this.wall += dt; const t = this.clock.tick(p.time, dt, p.playing, p.rate), here = p.key ?? WAKE, dur = p.duration > 1 ? p.duration : trackOf(here)?.duration ?? 240, left = dur - p.early - t; if (this.sharp.tick(dt)) this.stage.size(this.w, this.h, this.sharp.ratio);
    let s = this.fall.at({ id: p.id, here: p.key, next: p.next, t, left }); this.times.set(here, t);
    if (here !== WAKE) void this.prepare(here).catch(() => undefined);
    if (p.next && p.next !== here && (t > 9 || left < 40) && this.up.has(here) && this.entering < 0) void this.prepare(p.next).catch(() => undefined);
    // in through the cover, and out again: in the time of the person watching, not of the song
    if (this.entering >= 0) { const ok = !!this.of(here); this.entering += this.entering < 3.4 || ok ? dt : dt * .0; const open = step(3.4, 6.8, this.entering); s = { from: WAKE, to: here, open: here === WAKE ? 0 : open, near: 0 }; if (this.entering > 6.8 && ok) { this.entering = -1; this.shown = here; } }
    else if (this.leaving >= 0) { this.leaving += dt; s = { from: this.shown, to: WAKE, open: step(0, 1.7, this.leaving), near: 0 }; if (this.leaving > 2.3) { this.left?.(); this.left = null; } }
    let a = this.of(s.from), b = this.of(s.to), open = s.open, dark = 1;
    if (!a) { a = this.of(this.shown) ?? this.wakeLive; b = this.of(here); if (b && b !== a) { this.late += dt; open = step(0, 2.4, this.late); if (this.late > 2.4) { this.shown = here; this.late = 0; } } else { b = null; open = 0; } }
    else if (!b || b === a) { b = null; open = 0; if (s.from) this.shown = s.from; this.late = 0; } else if (open >= 1) { this.shown = b.key; }
    const k = 1 - Math.exp(-dt * 5); this.look.x += (-this.lookAt.x * .32 - this.look.x) * k; this.look.y += (-this.lookAt.y * .2 - this.look.y) * k;
    const aspect = this.w / this.h, place = (l: Live, look: { x: number; y: number }) => {
      if (l === this.wakeLive) { l.at(this.wall, 999, aspect, this.o.gentle, look, { enter: this.leaving >= 0 ? 9 : this.entering, fill: this.fill, out: this.leaving >= 0 ? step(.3, 2.1, this.leaving) : 0 }); return; }
      if (l.key === here) l.at(t, left, aspect, this.o.gentle, look); else if (l.key === p.next && l.key !== s.from) l.at(-Math.max(0, left), 999, aspect, this.o.gentle, look); else { const was = this.last.key === l.key ? this.last.t : this.times.get(l.key) ?? 0; l.at(was + (this.last.key === l.key ? t : 0), Math.max(-6, -t), aspect, this.o.gentle, look); }
    };
    if (this.lastId !== p.id) { if (this.lastId !== null) this.last = { key: this.lastHere, t: this.lastT, at: 0 }; this.lastId = p.id; } this.lastHere = here; this.lastT = t;
    place(a, this.look); if (b) place(b, this.look); let through: Through | null = null; if (b && open > 0) { const tr = trackOf(b.key), pal = tr?.world.palette; through = { to: b.shot, open, shape: (tr?.entrance.shape ?? "sleeve") as Shape, rim: pal?.[3] ?? "#ffffff", rim2: pal?.[2] ?? "#ffffff" }; }
    // what comes ahead of the next world
    a.shot.over = null; const nx = s.to && s.to !== WAKE && this.entering < 0 && this.leaving < 0 ? this.up.get(s.to) : null, tk = nx && trackOf(nx.key);
    if (nx && tk && s.near > 0 && nx.kit.pack) { if (this.heralds?.key !== nx.key) { this.heralds?.h.dispose(); this.heralds = { key: nx.key, h: new Heralds(tk, nx.def, nx.kit.pack, Object.keys(nx.params)) }; nx.at(0, 999, aspect, this.o.gentle, this.look); } this.heralds.h.at(this.wall, s.near, open, a.cam, nx); if (nx !== b) place(nx, this.look); a.shot.over = this.heralds.h.kit.scene; }
    if (this.entering >= 0) dark = 1; const haze = calm(); if (!this.o.gentle) for (const k of HAZE) haze[k] = a.haze[k] * (1 - open) + (b?.haze[k] ?? 0) * open; haze.hit = a.haze.hit * (1 - open); haze.age = a.haze.age; haze.hush = a.haze.hush * (1 - open);
    this.stage.draw(a.shot, through, this.wall, dt, haze, dark);
    if (!b && this.leaving < 0) this.drop(new Set([here, this.shown, p.next ?? here].filter((x) => x !== WAKE)));
    const i = this.stage.renderer.info.render; this.now = { state: { ...s, open }, t, name: this.of(here)?.line.name(t) ?? "", calls: i.calls, tris: i.triangles }; if (this.saidWorld !== here) { this.saidWorld = here; this.o.onWorld?.(p.key); }
  }
  private lastId: string | null = null; private lastHere = WAKE; private lastT = 0;
  /** Far enough through the cover to see where you are. */
  get arrived(): boolean { return this.entering < 0 || this.entering > 5.2; }
  dispose(): void { this.gone = true; for (const l of this.up.values()) l.dispose(); this.up.clear(); this.worlds.clear(); this.heralds?.h.dispose(); this.wakeLive.dispose(); this.cover.dispose(); this.stage.dispose(); }
}
export { frameGap };
