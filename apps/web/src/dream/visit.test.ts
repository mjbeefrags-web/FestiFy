import { describe, expect, it } from "vitest";
import { insideNow } from "./visit";

describe("being inside", () => {
  it("is the visit that was just asked for", () => { expect(insideNow({ dream: "b" }, "b")).toBe(true); });
  it("is not a visit left in the browser's history by an earlier load", () => { expect(insideNow({ dream: "a" }, "b")).toBe(false); expect(insideNow({ dream: true }, "b")).toBe(false); });
  it("is nobody after a reload", () => { expect(insideNow({ dream: "a" }, null)).toBe(false); expect(insideNow(null, null)).toBe(false); expect(insideNow({}, null)).toBe(false); });
});
