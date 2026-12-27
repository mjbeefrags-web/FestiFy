import { expect, test } from "vitest";
import { type Dials, ordinary } from "./psyche";

const none: Dials = { uMask: 0, uPull: 0, uSize: 0, uOut: 0, uWorld: 0, uOpen: 0, uTun: 1 };

test("trails, colours and lenses can use the short program", () => {
  expect(ordinary(none)).toBe(true);
  expect(ordinary({ ...none, uOut: 1 })).toBe(true); // it has finished bursting
});

test("anything that opens onto somewhere else needs the whole one", () => {
  for (const on of [{ uMask: 0.01 }, { uPull: 0.01 }, { uSize: 0.01 }, { uOut: 0.5 }, { uWorld: 1 }, { uOpen: 0.2 }, { uTun: 0.3 }]) expect(ordinary({ ...none, ...on }), JSON.stringify(on)).toBe(false);
});
