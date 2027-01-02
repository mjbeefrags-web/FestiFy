/** The wall of covers, worked out: what hangs where, and how it bends. Drawing it is components/Wall.tsx. Pure. */

export interface Hung<T> { /** Column after column, each from the top down. */ cells: T[]; cols: number; rows: number }

/** A door in every fourth column, starting where the first screen shows it. */
const DOOR_EVERY = 4, FIRST_DOOR = 1;
/** No screen is wider than this many covers. A wall that has no height yet asks for endless ones. */
const MOST = 60;

/** Every cover once, with doors among them, then round again until the wall is wider than the screen. */
export function hang<T>(items: readonly T[], doors: readonly T[], rows: number, least: number): Hung<T> {
  if (!items.length) return { cells: [], cols: 0, rows };
  const cells: T[] = [], enough = Math.min(MOST, least);
  let next = 0, door = 0, col = 0;
  for (; next < items.length || col < enough; col++) {
    const at = doors.length && col % DOOR_EVERY === FIRST_DOOR ? (col * 2 + 1) % rows : -1; // not the same height twice running
    for (let row = 0; row < rows; row++) cells.push(row === at ? doors[door++ % doors.length] : items[next++ % items.length]);
  }
  return { cells, cols: col, rows };
}

const mod = (v: number, n: number) => ((v % n) + n) % n;
/** What hangs there. Columns go on for ever in both directions. */
export const cellAt = <T>(w: Hung<T>, col: number, row: number): T => w.cells[mod(col, w.cols) * w.rows + row];

/** Where something is on a loop `size` long, measured from the middle. */
export function wrap(at: number, size: number): number { const v = mod(at + size / 2, size) - size / 2; return v === 0 ? 0 : v; }

/** The hanging of a cover closest to where you stand (in columns). */
export function nearest<T>(w: Hung<T>, is: (cell: T) => boolean, from: number): { col: number; row: number } | null {
  let best: { col: number; row: number } | null = null, gap = Infinity;
  w.cells.forEach((cell, i) => {
    if (!is(cell)) return;
    const off = wrap(Math.floor(i / w.rows) - from, w.cols);
    if (Math.abs(off) < gap) { gap = Math.abs(off); best = { col: Math.round(from + off), row: i % w.rows }; }
  });
  return best;
}

/** You stand inside the curve: the middle is furthest away and the sides come round to face you. `x` is from the middle, `wide` the whole width. */
export function stand(x: number, wide: number): { z: number; turn: number } {
  const n = x / (wide / 2 || 1), bent = Math.max(-1.4, Math.min(1.4, n));
  return { z: -150 + bent * bent * 190, turn: -bent * 21 };
}
