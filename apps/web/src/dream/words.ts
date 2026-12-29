/**
 * When each word lands. The words themselves are asked of the app's lyrics service when a song plays and are never kept:
 * nothing in this project has a line of a song in it. The service knows when a line starts. Where the words inside it fall
 * was measured from the recordings and is kept as numbers only (times.ts). A line nobody has measured is worked out here,
 * from how long its words are to say and from the beat: a good guess, and not a measurement.
 */
import type { Line } from "../player/lyrics";
import { fit } from "./fit";
import { before } from "./song";

export interface Word { text: string; t: number; /** Syllables, more or less. */ long: number; /** Seconds it lasts. */ for: number; /** 0 to 1, against the rest of the song. */ loud: number }
export interface Phrase { /** Which line of the song. */ i: number; t: number; end: number; words: Word[]; /** What somebody says behind it. */ aside: Word[] }

/** Seconds to say a syllable when nobody is in a hurry, the longest a line may take, and how long it stays when it's done. */
const SAY = .3, STAY = 1.5;
const syllables = (w: string): number => Math.max(1, (w.toLowerCase().replace(/[^a-z]/g, "").replace(/e$/, "").match(/[aeiouy]+/g) ?? []).length) + (/(.)\1\1|-\w+-/.test(w) ? 2 : 0);

/** The nearest quarter of a beat. */
function grid(beats: readonly number[]): (t: number) => number {
  if (beats.length < 2) return (t) => t;
  return (t) => { const i = Math.min(beats.length - 2, Math.max(0, before(beats, t))), a = beats[i], gap = (beats[i + 1] - a) / 4; return a + Math.round((t - a) / gap) * gap; };
}

/** One line, measured: the second it starts by the service's clock, then for every word how long after that it lands, how long it lasts, and how loud it is of 100. */
export type Times = readonly (readonly number[])[];
export function phrases(lines: readonly Line[], duration: number, beats: readonly number[], times?: Times | null): Phrase[] {
  const on = grid(beats), out: Phrase[] = [], small = beats.length > 1 ? (beats.at(-1)! - beats[0]) / (beats.length - 1) / 4 : .12;
  const cut = lines.map(({ text }) => { let deep = 0; return text.split(/\s+/).map((raw) => { const opens = (raw.match(/[([]/g) ?? []).length, shuts = (raw.match(/[)\]]/g) ?? []).length; deep += opens; const aside = deep > 0; deep = Math.max(0, deep - shuts); const word = raw.replace(/[()[\]]/g, ""); return { text: word, aside, long: syllables(word) }; }).filter((w) => w.text); });
  const kept = lines.map((_, i) => i).filter((i) => lines[i].text.trim()), laid = fit(kept.map((i) => lines[i]), kept.map((i) => cut[i].length), times), when = lines.map((l) => l.time); kept.forEach((i, k) => { when[i] = laid[k].time; });
  // a pause that is written down can't come before the line it ends
  when.forEach((t, i) => { if (!lines[i].text.trim() && i) when[i] = Math.max(t, when[i - 1] + .5); });
  kept.forEach((i, k) => {
    const all = cut[i], line = { time: when[i] }, next = when[i + 1] ?? duration, room = Math.max(.3, next - line.time);
    const real = laid[k].words; if (real?.length) {
      const words: Word[] = [], aside: Word[] = []; all.forEach((w, n) => (w.aside ? aside : words).push({ text: w.text, long: w.long, ...real[n] })); const z = real.at(-1)!, last = Math.max(...real.map((w) => w.t));
      out.push({ i, t: Math.min(...real.map((w) => w.t)), end: Math.max(last + .15, Math.min(next, Math.max(z.t + z.for, last) + STAY * .6)), words, aside }); return;
    }
    const total = all.reduce((n, w) => n + w.long, 0), takes = Math.min(room * .86, total * SAY); let said = 0, last = -Infinity; const words: Word[] = [], aside: Word[] = [];
    // the grid only if they all fit on it
    const fits = all.length * small < takes + small, step = fits ? small : takes / all.length * .5;
    for (const w of all) { let t = line.time + takes * said / total; if (fits) t = on(t); if (t <= last + step * .5) t = last + step; last = t; said += w.long; (w.aside ? aside : words).push({ text: w.text, t, long: w.long, for: 0, loud: .55 }); }
    if (last >= next) { const k = (next - line.time) * .92 / (last - line.time); for (const w of [...words, ...aside]) w.t = line.time + (w.t - line.time) * k; last = line.time + (last - line.time) * k; }
    const seq = [...words, ...aside].sort((a, b) => a.t - b.t); seq.forEach((w, k) => { w.for = Math.min(w.long * SAY, Math.max(.05, (seq[k + 1]?.t ?? next) - w.t)); });
    out.push({ i, t: Math.min(...all.length ? [...words, ...aside].map((w) => w.t) : [line.time]), end: Math.min(next, last + STAY), words, aside });
  });
  for (let i = 0; i + 1 < out.length; i++) out[i].end = Math.min(out[i].end, out[i + 1].t);
  return out;
}

/** Every letter of the song, in the order they are said, for a thing that is made of them. It has so much room; a new letter goes over the oldest, and the others stay where they are. */
export function spelt(all: readonly Phrase[]): { at(t: number, room: number): { c: string; /** Its place. */ k: number }[] } {
  const said = all.flatMap((p) => [...p.words, ...p.aside]).sort((a, b) => a.t - b.t).flatMap((w) => [...w.text.replace(/[^\p{L}\p{N}]/gu, "")].map((c) => ({ c, t: w.t }))), times = said.map((x) => x.t);
  return { at(t, room) { const n = before(times, t) + 1; return said.slice(Math.max(0, n - room), n).map(({ c }, i) => ({ c, k: (Math.max(0, n - room) + i) % room })); } };
}

/** Words the app keeps covered unless its 18+ switch is on. */
const STRONG = /^(?:mother)?(?:n[i1]gg|f+u+c+k|shit|bitch|puss(?:y|ies)|cunt|dick|cock|porn|whore|hoe)/i;
export function tame(word: string): string {
  if (!STRONG.test(word)) return word; const letters = word.match(/^[\w']+/)?.[0] ?? word;
  return letters[0] + "*".repeat(Math.max(1, letters.length - 2)) + letters.at(-1) + word.slice(letters.length);
}
