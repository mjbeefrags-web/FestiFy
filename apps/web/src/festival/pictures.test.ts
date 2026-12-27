import { afterEach, expect, test, vi } from "vitest";
import { loadPicture } from "./pictures";

afterEach(() => vi.unstubAllGlobals());

test("a picture is unpacked away from the show, the right way up, with its numbers untouched", async () => {
  const bitmap = { width: 4, height: 4, close: vi.fn() }, make = vi.fn(async () => bitmap);
  vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, blob: async () => "blob" }))); vi.stubGlobal("createImageBitmap", make);
  const t = await loadPicture("a.webp");
  expect(make).toHaveBeenCalledWith("blob", { imageOrientation: "flipY", premultiplyAlpha: "none", colorSpaceConversion: "none" });
  expect(t.image).toBe(bitmap); expect(t.flipY).toBe(false); expect(t.version).toBe(1);
  t.onUpdate?.(t); expect(bitmap.close).toHaveBeenCalled(); // the card has its copy
});
