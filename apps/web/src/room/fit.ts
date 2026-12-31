/** Words that swell to fill the line, the way a crowd fills a field. Anybody goes from 50 to 150 per cent wide. Pure. */
const NARROW = 50, WIDE = 150;

/** `measure` says how wide the words are at a size and a stretch. The letters stretch first; only a line that's still too long gets smaller. */
export function fitLine(measure: (size: number, stretch: number) => number, wide: number, biggest: number, smallest = 24): { size: number; stretch: number } {
  if (wide <= 0) return { size: biggest, stretch: 100 };
  const narrow = measure(biggest, NARROW);
  if (narrow > wide) return { size: Math.max(smallest, Math.floor((biggest * wide) / narrow)), stretch: NARROW };
  if (measure(biggest, WIDE) <= wide) return { size: biggest, stretch: WIDE };
  let lo = NARROW, hi = WIDE;
  for (let i = 0; i < 8; i++) { const mid = (lo + hi) / 2; if (measure(biggest, mid) > wide) hi = mid; else lo = mid; }
  return { size: biggest, stretch: lo };
}

const GUESTS = /\s*[([](?:feat|ft|featuring|with|prod)\b[^)\]]*[)\]]/gi;
const KIND = /\s*[([](?:official|lyrics?|audio|video|visuali[sz]er|explicit|clean|hd|hq|4k|remaster(?:ed)?)\b[^)\]]*[)\]]/gi;
const TAIL = /\s+[-–]\s+(?:\d{4}\s+)?remaster(?:ed)?\b.*$/i;
/** A song's name the way you'd say it. */
export function spoken(title: string): string {
  return title.replace(GUESTS, "").replace(KIND, "").replace(TAIL, "").trim() || title;
}

export interface Row { text: string; size: number; stretch: number }
/** Cut between words into this many lines as close to the same length as they come. */
function cut(words: string[], lines: number): string[] {
  if (lines === 1) return [words.join(" ")];
  const each = words.join(" ").length / lines;
  let first = 1;
  while (first < words.length - lines + 1 && Math.abs(words.slice(0, first + 1).join(" ").length - each) < Math.abs(words.slice(0, first).join(" ").length - each)) first++;
  return [words.slice(0, first).join(" "), ...cut(words.slice(first), lines - 1)];
}

/** A name as poster lettering: up to three lines, each stretched to the same width. More lines only when fewer would make it small. */
export function stack(text: string, wide: number, biggest: number, measure: (text: string, size: number, stretch: number) => number): Row[] {
  const words = text.split(/\s+/).filter(Boolean);
  const set = (n: number) => cut(words, n).map((t): Row => ({ text: t, ...fitLine((s, w) => measure(t, s, w), wide, biggest, 18) }));
  let rows = set(1);
  for (let n = 2; n <= Math.min(3, words.length) && Math.min(...rows.map((r) => r.size)) < biggest * 0.62; n++) rows = set(n);
  return rows;
}
