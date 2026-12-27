import { expect, test } from "vitest";
import { reordered, worked } from "./order";

/** A sheet of squares, its triangles thrown about. */
function sheet(n: number): { index: Uint16Array; vertices: number } {
  const tris: number[][] = [], at = (x: number, y: number) => y * (n + 1) + x;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) tris.push([at(x, y), at(x + 1, y), at(x, y + 1)], [at(x + 1, y), at(x + 1, y + 1), at(x, y + 1)]);
  let seed = 7; for (let i = tris.length - 1; i > 0; i--) { seed = (seed * 16807) % 2147483647; const j = seed % (i + 1); [tris[i], tris[j]] = [tris[j], tris[i]]; }
  return { index: Uint16Array.from(tris.flat()), vertices: (n + 1) ** 2 };
}
const same = (index: ArrayLike<number>) => { const all: string[] = []; for (let i = 0; i < index.length; i += 3) { const t = [index[i], index[i + 1], index[i + 2]], k = t.indexOf(Math.min(...t)); all.push([t[k], t[(k + 1) % 3], t[(k + 2) % 3]].join()); } return all.sort(); };

test("the same triangles, facing the same way, in another order", () => {
  const { index, vertices } = sheet(20), out = reordered(index, vertices);
  expect(out).toBeInstanceOf(Uint16Array);
  expect(same(out)).toEqual(same(index));
});

test("a point is worked out far less often", () => {
  const { index, vertices } = sheet(60);
  expect(worked(index)).toBeGreaterThan(2);
  expect(worked(reordered(index, vertices))).toBeLessThan(0.85);
});

test("the original is left alone, big models keep their big numbers, and nothing at all is fine", () => {
  const { index, vertices } = sheet(6), before = index.slice();
  reordered(index, vertices);
  expect(index).toEqual(before);
  expect(reordered(Uint32Array.from(index), vertices)).toBeInstanceOf(Uint32Array);
  expect(reordered(new Uint16Array(0), 0)).toHaveLength(0);
});
