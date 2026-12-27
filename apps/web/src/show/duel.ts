/**
 * Rodeo: him on the stage, and the other one of him, the size of a tower block, in the city behind it. They fight through
 * the song. Near the end the one on stage drifts off, eyes alight; the other one claps, comes down out of the smoke, shirt off,
 * to the same size, and lands beside him. On the last drop that one raps, he stares at it, and a tree comes up through the stage.
 * Then the two are one again and the party goes on. Played as a whole album, only the last song ends it. Pure.
 */
import type { InShow, PlanSection } from "./plan";

export type Phase = "stirs" | "fight" | "trance" | "clap" | "down" | "raps" | "merged";
export interface DuelSong { duration: number; bpm: number; sections: readonly Pick<PlanSection, "start" | "end" | "label" | "energy">[]; drops: readonly { t: number }[]; show: InShow | null }
export interface DuelPlan { song: DuelSong; beat: number; /** When the first blow falls, and when they become one (null: not tonight, not yet). */ fight: number; merge: number | null; /** For how many beats the big one has the microphone. */ rap: number; /** 0..1 how near the big one comes. */ near: number }
export interface Duel {
  phase: Phase;
  /** 0..1 how far the big one has risen; what it is doing. */ up: number; giant: string; /** The beat that counts from, if not the first. */ late?: number;
  /** What he does on stage. null: he performs. */ hero: string | null;
  /** This is the beat a blow lands on, and who threw it. */ blow: "giant" | "hero" | null;
  /** 0..1 light in his eyes, the tree, and the big one pouring into him. */ eyes: number; tree: number; pour: number;
  /** 0..1 from the sky to the stage, and from his size to ours. */ down: number; /** Beats into this phase, for the camera. */ since: number; /** 0..1 of the way through the rapping. */ through: number;
}

const TRANCE = 32, CLAP = 8, DOWN = 18, RAP = 64;
/** What the big one does with the microphone, eight beats each. */
const RAPS = ["a.knees", "a.pogo", "a.spit", "a.rocket", "a.plant", "a.throw", "a.rock"];
const clamp = (v: number) => Math.max(0, Math.min(1, v)), ease = (v: number) => { const u = clamp(v); return u * u * (3 - 2 * u); };

export function duelPlan(song: DuelSong): DuelPlan {
  const beat = 60 / (song.bpm || 126), bar = beat * 4, last = song.drops.at(-1)?.t ?? 0, first = song.drops[0]?.t ?? Infinity, ends = !song.show || song.show.part === "close" || song.show.no === song.show.of;
  const merge = ends ? (last > song.duration * 0.45 ? last : Math.round((song.duration * 0.72) / bar) * bar) : null, room = (merge ?? song.duration) - (TRANCE + 32) * beat, rap = merge === null ? RAP : Math.max(8, Math.min(RAP, Math.floor(((song.duration - merge) / beat - 12) / 8) * 8));
  return { song, beat, merge, rap, fight: first < room ? first : Math.max(0, Math.min(8 * bar, Math.floor(room / 2 / bar) * bar)), near: song.show ? 0.5 + 0.5 * (song.show.no / Math.max(1, song.show.of)) : 1 };
}

/** One bar each: what the big one throws, and what it does to him. */
const BLOWS: { giant: string; hero: string; by: "giant" | "hero" }[] = [
  { giant: "g.smash", hero: "a.duck", by: "giant" }, { giant: "g.kick", hero: "a.duck", by: "giant" }, { giant: "g.reel", hero: "a.swing", by: "hero" }, { giant: "g.stamp", hero: "a.hit", by: "giant" }, { giant: "g.slam", hero: "a.hit", by: "giant" },
  { giant: "g.reel", hero: "a.shove", by: "hero" }, { giant: "g.punch", hero: "a.duck", by: "giant" }, { giant: "g.smash", hero: "a.hit", by: "giant" }, { giant: "g.reel", hero: "a.shove", by: "hero" }, { giant: "g.slam", hero: "a.duck", by: "giant" }, { giant: "g.kick", hero: "a.hit", by: "giant" },
];
/** Between rounds, two bars each. He never stops to look at you here: he does that once a song, out of the black hole (moments.ts). Quiet parts have room for three of these, loud ones for one. */
const REST = [["g.whip", "g.breathe", "g.hurl"], ["g.breathe", "g.look", "g.whip"], ["g.hurl", "g.whip", "g.breathe"], ["a.rage", "g.breathe", "g.loom"]], QUICK = ["g.hurl", "g.whip", "g.breathe", "g.whip"];

/** `beat`: the beat the dancing is on, so that everybody's fist lands with the drums. */
export function duel(p: DuelPlan, t: number, beat: number): Duel {
  const B = p.beat, M = p.merge ?? Infinity, bar = Math.floor(beat / 4 + 1e-6), mod = (a: number, n: number) => ((a % n) + n) % n, d = (o: Partial<Duel>): Duel => ({ phase: "stirs", up: 0, giant: "g.loom", hero: null, blow: null, eyes: 0, tree: 0, pour: 0, down: 0, since: 0, through: 0, ...o });
  if (t >= M + p.rap * B) { const b = (t - M) / B - p.rap; return d({ phase: "merged", up: b < 4 ? 1 - ease(b / 4) : 0, giant: "a.spread", hero: b < 8 ? "a.spread" : null, eyes: 1, tree: 0.98 + 0.02 * ease(b / 4), pour: b < 6 ? ease(b / 1.5) * (1 - ease((b - 4) / 2)) : 0, down: 1, since: b }); }
  if (t >= M) { const b = (t - M) / B; return d({ phase: "raps", up: 1, giant: RAPS[Math.floor(b / 8 + 1e-6) % RAPS.length], hero: "a.gaze", eyes: 1, tree: 0.04 + 0.94 * clamp(b / (p.rap - 2)), down: 1, since: b, through: b / p.rap }); }
  if (t >= M - TRANCE * B) {
    const b = (t - (M - TRANCE * B)) / B, eyes = ease((b - 1) / 5), fall = ease((b - DOWN) / (TRANCE - DOWN - 1.5));
    return d({ phase: b < CLAP ? "trance" : b < DOWN ? "clap" : "down", up: p.near + (1 - p.near) * fall, giant: b < CLAP ? "g.loom" : b < DOWN ? "g.clap" : "a.spread", hero: b < DOWN + 5 ? "a.trance" : "a.gaze", eyes, tree: 0.04 * ease((b - DOWN) / (TRANCE - DOWN)), down: fall, since: b < CLAP ? b : b < DOWN ? b - CLAP : b - DOWN });
  }
  if (t < p.fight) return d({ up: p.near * (0.12 + 0.38 * ease(t / Math.max(1, p.fight))), giant: bar % 4 < 2 ? "g.loom" : "g.look" });
  const s = p.song.sections.find((x) => t >= x.start && t < x.end), loud = s?.label === "drop" || s?.label === "chorus", on = loud ? mod(bar, 8) < 6 : mod(bar, 8) < 2, up = p.near * (0.5 + 0.5 * ease((t - p.fight) / (4 * B)));
  if (!on) return d({ phase: "fight", up, giant: loud ? QUICK[mod(Math.floor(bar / 8), 4)] : REST[mod(Math.floor(bar / 8), 4)][Math.floor((mod(bar, 8) - 2) / 2)] });
  const x = BLOWS[mod(Math.floor(bar / 8) * 5 + mod(bar, 8), BLOWS.length)];
  return d({ phase: "fight", up, giant: x.giant, hero: x.hero, blow: mod(Math.floor(beat + 1e-6), 4) === 2 ? x.by : null });
}
