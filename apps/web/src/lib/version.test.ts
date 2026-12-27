import { expect, test } from "vitest";
import { isNewer } from "./version";

test("only a higher version counts as new", () => {
  expect(isNewer("3.5.0", "3.4.0")).toBe(true);
  expect(isNewer("3.10.0", "3.9.2")).toBe(true);
  expect(isNewer("4.0.0", "3.9.9")).toBe(true);
  expect(isNewer("3.4.0", "3.4.0")).toBe(false);
  expect(isNewer("3.3.9", "3.4.0")).toBe(false);
});

test("something that isn't a version is never new", () => {
  for (const v of [undefined, "", "dev"]) expect(isNewer(v, "3.4.0")).toBe(false);
});
