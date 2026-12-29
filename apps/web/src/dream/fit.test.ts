import { expect, it } from "vitest";
import { fit } from "./fit";
import { phrases, type Times } from "./words";

/** Twelve lines of two to five words, four seconds apart, each word a quarter of a second after the last. */
const count = [3, 2, 4, 5, 3, 3, 2, 5, 4, 3, 2, 4], start = count.map((_, i) => 5 + i * 4);
const times: Times = count.map((n, i) => [start[i], ...Array.from({ length: n }, (_, k) => [k * .25, .2, 50]).flat()]);
const lines = (off: (i: number) => number, n = count) => n.map((c, i) => ({ time: start[i] + off(i), text: Array.from({ length: c }, () => "la").join(" ") }));
const lands = (l: { time: number; text: string }[]) => phrases(l, 60, [], times).map((p) => p.words[0].t);

it("keeps the measured second when the service's lines are late by more and more", () => { lands(lines((i) => i * .2)).forEach((t, i) => expect(t).toBeCloseTo(start[i])); });
it("moves everything along when it is the same song cut to start later", () => { lands(lines((i) => 1.6 + (i % 2) * .05)).forEach((t, i) => expect(Math.abs(t - start[i] - 1.6)).toBeLessThan(.08)); });
it("does not let a late line take the times of the one after it", () => { const l = lines(() => 0); l[4] = { ...l[4], time: start[4] + 2.4 }; expect(lands(l)[4]).toBeCloseTo(start[4]); expect(lands(l)[5]).toBeCloseTo(start[5]); });
it("still knows a line that is written with one word more", () => { const n = [...count]; n[3] = 6; const p = phrases(lines((i) => i * .2, n), 60, [], times)[3]; expect(p.words).toHaveLength(6); expect(p.words[0].t).toBeCloseTo(start[3]); expect(p.words[5].t).toBeLessThanOrEqual(start[3] + 1.3); });
it("corrects a line nobody measured by how late its neighbours are", () => { const rows = times.filter((_, i) => i !== 6), l = lines(() => 2); l.forEach((x, i) => { if (i > 8) x.time -= 2; }); const p = phrases(l, 60, [], rows); expect(Math.abs(p[6].words[0].t - start[6])).toBeLessThan(.2); });
it("says nothing about a song it has no times for", () => { expect(fit(lines(() => 0), count, null).every((x) => x.words === null && x.time !== undefined)).toBe(true); });
