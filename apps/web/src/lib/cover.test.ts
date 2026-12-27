import { expect, test } from "vitest";
import { coverAt, coverSet } from "./cover";

const ours = "/api/v1/albums/4/cover?v=987b84a064";

test("a cover from the library can be asked for at a size", () => {
  expect(coverAt(ours, 96)).toBe(`${ours}&w=96`);
});

test("pictures from anywhere else are left alone", () => {
  for (const src of ["https://e-cdns-images.dzcdn.net/images/cover/1/500x500.jpg", "blob:http://x/1", ""]) {
    expect(coverAt(src, 96)).toBe(src);
    expect(coverSet(src)).toBeUndefined();
  }
});

test("the browser gets every size to pick from", () => {
  expect(coverSet(ours)).toBe(`${ours}&w=96 96w, ${ours}&w=320 320w, ${ours}&w=640 640w`);
});
