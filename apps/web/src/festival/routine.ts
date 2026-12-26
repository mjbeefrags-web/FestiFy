/** What each of the six dances, in counts of eight. The moves are animated so that every shape is finished on its count; this makes sure everybody starts them there. Pure. */
import type { MoveId } from "../show/plan";
import { CREWS, crewMove } from "./roam";

export interface Ask { /** What the show wants. */ base: MoveId; beat: number; i: number; n: number; /** In their three crews, doing three things. */ crews: boolean; split: { hard: MoveId; soft: MoveId } | null }
export interface Dance { clip: string; /** Beats behind the first pair. */ lag: number }

const HELD: readonly string[] = ["still", "kneel", "bow"], GENTLE: readonly string[] = ["float", "wave", "reach", "glide", "tide", "wings", "tilt"];
const HARD = ["v.salute", "v.slice", "v.spin", "v.kick", "v.clap"], SOFT = ["v.wave", "v.spin"];
/** Everybody, one pair after another, everybody, each pair its own. The song's own move is the first of them. */
const SHAPE = ["song", "canon", "together", "pairs"] as const;
/** How far ahead of the count they leave the last thing they were doing: about as long as changing over takes. */
const EARLY = 0.45;

export function routine(o: Ask): Dance {
  if (HELD.includes(o.base)) return { clip: o.base, lag: 0 };
  const pair = Math.floor(o.i / 2), lagOf = (k: number) => (!o.crews && SHAPE[((k % 4) + 4) % 4] === "canon" ? Math.min(2, pair) : 0), now = Math.floor((o.beat + EARLY) / 8), k = o.beat - lagOf(now) + EARLY >= now * 8 ? now : now - 1; // whoever follows finishes the last eight first
  const list = GENTLE.includes(o.base) ? SOFT : HARD, own = (j: number) => list[(((k * 2 + j) % list.length) + list.length) % list.length], lag = lagOf(k);
  if (o.crews) {
    const c = o.i % CREWS, turn = Math.max(0, k); if (o.split) return { clip: crewMove(o.base, c, turn, o.split), lag };
    const lead = Math.floor(turn / 2) % CREWS; return { clip: c === lead ? o.base : own((c - lead + CREWS) % CREWS), lag };
  }
  const shape = SHAPE[((k % 4) + 4) % 4]; if (shape === "song") return { clip: o.base, lag };
  return { clip: shape === "pairs" && pair % 3 === 2 && list === SOFT ? o.base : own(shape === "pairs" ? pair % 3 : 0), lag };
}
