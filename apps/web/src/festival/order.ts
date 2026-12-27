/**
 * The order a model's triangles are drawn in. Neighbours share points, and a graphics card remembers the last
 * few it worked out: draw neighbours together and each point is posed about once instead of two or three times.
 * Nothing about the shape changes. (Sander, Nehab and Barczak, "Fast Triangle Reordering", 2007.)
 */

/** How many points a card can be trusted to remember. */
const KEPT = 20;

export function reordered<T extends Uint16Array | Uint32Array>(index: T, vertices: number): T {
  const out = index.slice() as T, live = new Uint32Array(vertices), from = new Uint32Array(vertices + 1);
  for (const v of index) live[v]++;
  for (let v = 0; v < vertices; v++) from[v + 1] = from[v] + live[v];
  const touching = new Uint32Array(index.length), fill = from.slice(); // which triangles each point is part of
  for (let i = 0; i < index.length; i++) touching[fill[index[i]]++] = (i / 3) | 0;
  const drawn = new Uint8Array(index.length / 3), since = new Uint32Array(vertices), dead: number[] = [];
  let now = KEPT + 1, next = 0, n = 0, fan = index.length ? index[0] : -1;
  while (fan >= 0) {
    const near: number[] = [];
    for (let k = from[fan]; k < from[fan + 1]; k++) {
      const t = touching[k]; if (drawn[t]) continue;
      drawn[t] = 1;
      for (let c = 0; c < 3; c++) { const v = index[t * 3 + c]; out[n++] = v; dead.push(v); near.push(v); live[v]--; if (now - since[v] > KEPT) since[v] = now++; }
    }
    // go on from the oldest neighbour that will still be remembered when its own triangles are done
    let best = -1, most = -1;
    for (const v of near) if (live[v]) { const age = now - since[v], worth = age + 2 * live[v] <= KEPT ? age : 0; if (worth > most) { most = worth; best = v; } }
    while (best < 0 && dead.length) { const v = dead.pop()!; if (live[v]) best = v; }
    while (best < 0 && next < vertices) { if (live[next]) best = next; next++; }
    fan = best;
  }
  return out;
}

/** Points worked out per triangle, on a card that remembers 32. Three is the worst there is; about a half is the best. */
export function worked(index: ArrayLike<number>): number {
  const kept: number[] = []; let n = 0;
  for (let i = 0; i < index.length; i++) if (!kept.includes(index[i])) { n++; kept.push(index[i]); if (kept.length > 32) kept.shift(); }
  return n / (index.length / 3);
}
