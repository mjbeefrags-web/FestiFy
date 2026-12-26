export interface Line {
  time: number;
  text: string;
}

/** Parse LRC ("[01:02.34] words") into timed lines. */
export function parseLrc(lrc: string): Line[] {
  const lines: Line[] = [];
  for (const raw of lrc.split(/\r?\n/)) {
    const stamps = [...raw.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)];
    if (!stamps.length) continue;
    const text = raw.replace(/\[[^\]]*\]/g, "").trim();
    for (const m of stamps) lines.push({ time: Number(m[1]) * 60 + Number(m[2]), text });
  }
  return lines.sort((a, b) => a.time - b.time);
}

export function activeIndex(lines: Line[], time: number): number {
  let lo = 0, hi = lines.length - 1, found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (lines[mid].time <= time + 0.25) {
      found = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  return found;
}

/** `n` sung lines round the one being sung, which is second so that the next ones show. Gaps are left out. */
export function around(lines: Line[], active: number, n: number): (Line & { now: boolean })[] {
  const sung = lines.map((l, i) => ({ ...l, i })).filter((l) => l.text);
  const now = sung.reduce((last, l, k) => (l.i <= active ? k : last), -1);
  const from = Math.max(0, Math.min(now - 1, sung.length - n));
  return sung.slice(from, from + n).map(({ i: _, ...l }, k) => ({ ...l, now: from + k === now }));
}
