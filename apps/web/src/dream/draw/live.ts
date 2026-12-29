/** One world, standing. Given a second of its song it puts everything where it belongs in that second, wherever it was before. */
import * as THREE from "three";
import type { ShowScript } from "../../festival/analysis/analyze";
import { SongMap } from "../song";
import type { Line } from "../../player/lyrics";
import { warpOf } from "../path";
import { fit, snap, Timeline } from "../timeline";
import { type Phrase, phrases, tame } from "../words";
import type { DreamCue, Hear } from "../types";
import { type Frame, Kit, lens, type WorldDef } from "./kit";
import { Letters } from "./letters";
import type { Pack } from "./pack";
import { Say, type Voices } from "./say";
import { calm, HAZE, type Haze, type Shot } from "./stage";
import { Drive, Moves } from "../drive";
import { timesOf } from "../times";

/** How often a distance is measured: ten times a second, and straight lines in between. */
const HZ = 10;
/** Every way through a song, added up once. */
export class Ways {
  private sums: Record<string, Float64Array> = {}; readonly end: Record<string, number> = {};
  constructor(map: SongMap, line: Timeline, ways: NonNullable<WorldDef["ways"]>) {
    const n = Math.ceil(map.duration * HZ) + 1, names = Object.keys(ways), p: Record<string, number> = {}; for (const k of names) this.sums[k] = new Float64Array(n + 1);
    for (let i = 0; i < n; i++) { const t = (i + .5) / HZ, h = map.at(t); line.at(t, p); for (const k of names) this.sums[k][i + 1] = this.sums[k][i] + ways[k](p, h) / HZ; }
    for (const k of names) this.end[k] = this.sums[k][n];
  }
  at(t: number, out: Record<string, number> = {}): Record<string, number> {
    for (const k in this.sums) { const s = this.sums[k], x = t * HZ, i = Math.floor(x), n = s.length - 1; out[k] = x < 0 ? x * s[1] : i >= n ? s[n] + (x - n) * (s[n] - s[n - 1]) : s[i] + (s[i + 1] - s[i]) * (x - i); }
    return out;
  }
}

export class Live {
  readonly kit: Kit; readonly cam = new THREE.PerspectiveCamera(60, 1.6, .1, 900); private move: (f: Frame) => void; private ways!: Ways; map!: SongMap; line!: Timeline; private p: Record<string, number> = {}; private way: Record<string, number> = {}; ready = false; shot: Shot; hear!: Hear; private story: (t: number) => number = (t) => t; private drive: Drive = new Drive([], 1); private moves: Moves | null = null; /** How far gone you are, right now. */ readonly haze: Haze = calm(); private words: Say | null = null; private sung: { lines: readonly Line[]; voices: Voices; clean: boolean } | null = null; private gone = false; /** When its words are standing. */ said: Promise<void> | null = null;
  constructor(readonly key: string, readonly def: WorldDef, pack: Pack | null, private written: { cues: DreamCue[]; duration: number }, plenty: number, script: ShowScript | null = null) {
    this.song(script, written.duration); this.kit = new Kit(def, pack, Object.keys(this.line.at(0)), plenty); this.move = def.build(this.kit); this.shot = { scene: this.kit.scene, cam: this.cam, look: def.look ?? {} };
  }
  /** Tell it which recording this is. */
  song(script: ShowScript | null, duration?: number, bpm?: number): void {
    this.map = new SongMap(script, duration, bpm); const cues = fit(this.written.cues, this.written.duration, this.map.duration), k = cues[0] === this.written.cues[0] ? 1 : this.map.duration / this.written.duration, moved = snap(cues, script); this.line = new Timeline(moved);
    const pairs = this.written.cues.filter((c) => c.on === "drop").flatMap((c): [number, number][] => { const m = moved.find((x) => x.name === c.name); return m ? [[c.t, m.t]] : []; }); this.story = pairs.length ? warpOf(pairs) : (t) => t / k; if (this.sung) void this.sing(this.sung.lines, this.sung.voices, this.sung.clean); this.felt([]); this.ways = new Ways(this.map, this.line, this.def.ways ?? {});
  }
  /** What pushes the world: the words, or if nobody knows them the shouts that stand out of the recording. */
  private felt(all: Phrase[]): void {
    const cries = this.map.script?.accents ?? []; this.drive = new Drive([...all, { i: -1, t: 0, end: 0, aside: [], words: cries.filter((t) => !all.some((p) => t > p.t - 4 && t < p.end + 6)).map((t) => ({ text: "", t, long: 1, for: .2, loud: .6 })) }], this.map.duration, (t) => this.map.quiet(t));
    this.moves = this.def.moves ? new Moves(this.def.moves, this.drive.times.map((t) => this.story(t))) : null;
  }
  /** The words of the song, as the app's lyrics service has them. */
  async sing(lines: readonly Line[], voices: Voices, clean: boolean): Promise<void> {
    this.sung = { lines, voices, clean }; const all = phrases(clean ? lines.map((l) => ({ ...l, text: l.text.split(/(\s+|(?<=[(\["-]))/).map(tame).join("") })) : lines, this.map.duration, this.map.script?.beats ?? [], await timesOf(this.key)); if (!all.length || this.gone || this.sung?.lines !== lines) return; this.felt(all); const mine = this.sung, off = () => this.gone || this.sung !== mine, letters = await Letters.of(lines.map((l) => l.text).join(""), off); if (!letters) return; if (off()) { letters.dispose(); return; }
    this.words?.dispose(); this.words = new Say(letters, all, this.def.voices ?? voices, this.def.route ?? null, this.story); this.kit.scene.add(this.words.group);
  }
  get params(): Record<string, number> { return this.p; }
  /** `t` seconds in, `left` to go. `say`: numbers that come from outside the song. */
  at(t: number, left: number, aspect: number, gentle: boolean, look: { x: number; y: number }, say?: Record<string, number>): void {
    const h = (this.hear = this.map.at(t)), u = this.kit.u, undo = Math.min(1, Math.max(0, (14 - left) / 18)); for (const k in this.p) this.p[k] = 0; this.line.at(t, this.p); const w = h.word = this.drive.at(t), s = this.story(t), f = this.def.feel ?? {}; this.moves?.at(s, this.p); this.ways.at(gentle ? t * .12 : t, this.way); if (say) Object.assign(this.p, say); if (gentle) { h.kick *= .25; h.word = { ...w, hit: w.hit * .2, held: w.held * .3, rush: 0 }; }
    u.uT.value = this.drive.flow(t); u.uHit.value = h.word.hit; u.uHeld.value = h.word.held; u.uRush.value = h.word.rush; u.uHush.value = w.hush; u.uWord.value = w.n; u.uSide.value = w.side; (u.uRip.value as THREE.Vector4).set(w.age, gentle ? 0 : w.loud * Math.exp(-w.age * 2.4) * (1 - w.rush * .6), f.wave ?? 55, 5 + w.age * 14); u.uGo.value = h.go; u.uKick.value = h.kick; u.uBass.value = h.bass; u.uHigh.value = h.high; u.uVoice.value = h.voice; u.uEnergy.value = h.energy; u.uBeat.value = Math.max(0, h.beat + h.beatPhase); u.uUndo.value = undo; u.uAspect.value = aspect; for (const k in this.p) { const x = u["p_" + k]; if (x) x.value = this.p[k]; }
    const cam = this.cam; cam.aspect = aspect; cam.fov = 60; cam.up.set(0, 1, 0); cam.rotation.set(0, 0, 0); cam.position.set(0, 0, 0);
    this.move({ h, s, p: this.p, way: this.way, end: this.ways.end, undo, left, cam, aspect, gentle });
    // every word is a push: the view closes in on it, and closer with each one of a quick run
    if (!gentle) { const k = f.punch ?? 2.4; cam.fov = cam.fov * (1 - .17 * w.rush) - k * w.hit; cam.rotateZ(w.side * w.hit * .010 * k * .5); cam.rotateX(w.hit * .0035 * k); }
    const z = this.haze, m = f.smear ?? 1; for (const k of HAZE) z[k] = gentle ? 0 : this.p[k] ?? 0; if (!gentle) { z.trail = Math.min(1, z.trail + .75 * m * w.held); z.two += .45 * m * w.held; z.melt += .5 * m * w.held; z.hit = w.hit * w.loud * (f.ring ?? .8); z.age = w.age; z.hush = w.hush; }
    // a tall screen sees as much from side to side as it can without a fish eye
    cam.fov = lens(cam.fov, aspect);
    cam.rotateY(look.x); cam.rotateX(look.y); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); (u.uEye.value as THREE.Vector3).copy(cam.position); this.words?.at(t, h, cam, aspect, gentle); this.words?.spell(t, this.kit);
  }
  dispose(): void { this.gone = true; this.words?.dispose(); this.kit.dispose(); }
}
