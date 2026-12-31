import { describe, expect, it } from "vitest";
import { fromName, readTags } from "./tags";

const latin = (s: string) => [...s].map((c) => c.charCodeAt(0));
const be = (n: number, size = 4) => Array.from({ length: size }, (_, i) => Math.floor(n / 256 ** (size - 1 - i)) % 256);
const safe = (n: number) => [n >> 21 & 127, n >> 14 & 127, n >> 7 & 127, n & 127];
const file = (bytes: number[]) => new Uint8Array(bytes).buffer;
const PIC = [0xff, 0xd8, 1, 2, 3];

const frame = (id: string, body: number[], v4 = false) => [...latin(id), ...(v4 ? safe(body.length) : be(body.length)), 0, 0, ...body];
const id3 = (frames: number[], version = 3) => [...latin("ID3"), version, 0, 0, ...safe(frames.length + 20), ...frames, ...Array<number>(20).fill(0), 0xff, 0xfb];
const atom = (name: string, body: number[]) => [...be(body.length + 8), ...latin(name), ...body];
const data = (kind: number, body: number[]) => atom("data", [...be(kind), 0, 0, 0, 0, ...body]);

describe("what a song file says about itself", () => {
  it("reads an MP3 in the old alphabet and in UTF-16", () => {
    const wide = [1, 0xff, 0xfe, ...[..."عمرو"].flatMap((c) => [c.charCodeAt(0) & 255, c.charCodeAt(0) >> 8]), 0, 0];
    const t = readTags(file(id3([...frame("TIT2", [0, ...latin("Caf\xe9")]), ...frame("TPE1", wide), ...frame("TALB", [0, ...latin("Nights")]), ...frame("TRCK", [0, ...latin("7/12")]), ...frame("TYER", [0, ...latin("2004")])])));
    expect(t).toMatchObject({ title: "Café", artist: "عمرو", album: "Nights", number: 7, year: 2004 });
  });
  it("reads the newer kind, with UTF-8, long frames and a cover", () => {
    const pic = [0, ...latin("image/jpeg"), 0, 3, 0, ...PIC, ...Array<number>(200).fill(9)];
    const t = readTags(file(id3([...frame("APIC", pic, true), ...frame("TIT2", [3, ...new TextEncoder().encode("Über")], true), ...frame("TDRC", [3, ...latin("2015-09-04")], true)], 4)));
    expect(t.title).toBe("Über"); expect(t.year).toBe(2015);
    expect(t.picture?.type).toBe("image/jpeg"); expect([...t.picture!.bytes.slice(0, 5)]).toEqual(PIC); expect(t.picture!.bytes.length).toBe(205);
  });
  it("reads an M4A wherever its list is", () => {
    const list = atom("ilst", [...atom("\xa9nam", data(1, latin("Antidote"))), ...atom("\xa9ART", data(1, latin("Someone"))), ...atom("\xa9alb", data(1, latin("Record"))), ...atom("trkn", data(0, [0, 0, 0, 9, 0, 16, 0, 0])), ...atom("covr", data(14, PIC))]);
    const t = readTags(file([...atom("ftyp", latin("M4A ")), ...atom("mdat", Array<number>(64).fill(5)), ...atom("moov", atom("udta", atom("meta", [0, 0, 0, 0, ...atom("hdlr", Array<number>(8).fill(0)), ...list])))]));
    expect(t).toMatchObject({ title: "Antidote", artist: "Someone", album: "Record", number: 9 });
    expect(t.picture).toMatchObject({ type: "image/png" });
  });
  it("reads a FLAC", () => {
    const le = (n: number) => be(n).reverse(), note = (s: string) => { const b = [...new TextEncoder().encode(s)]; return [...le(b.length), ...b]; };
    const notes = [...le(3), ...latin("lib"), ...le(3), ...note("TITLE=One"), ...note("artist=Two"), ...note("TRACKNUMBER=3")];
    const pic = [...be(3), ...be(9), ...latin("image/png"), ...be(0), ...be(0), ...be(0), ...be(0), ...be(0), ...be(PIC.length), ...PIC];
    const t = readTags(file([...latin("fLaC"), 0, ...be(4, 3), 1, 2, 3, 4, 4, ...be(notes.length, 3), ...notes, 0x86, ...be(pic.length, 3), ...pic]));
    expect(t).toMatchObject({ title: "One", artist: "Two", number: 3 }); expect([...t.picture!.bytes]).toEqual(PIC);
  });
  it("says nothing, and doesn't fall over, when a file is odd or cut short", () => {
    expect(readTags(file([]))).toEqual({});
    expect(readTags(file(latin("RIFFxxxxWAVE")))).toEqual({});
    const whole = id3(frame("TIT2", [0, ...latin("A long enough title")]));
    for (let n = 0; n < whole.length; n++) expect(() => readTags(file(whole.slice(0, n)))).not.toThrow();
    expect(() => readTags(file([...latin("fLaC"), 4, 255, 255, 255, 1]))).not.toThrow();
    expect(() => readTags(file([...be(0), ...latin("ftyp"), 1, 2]))).not.toThrow();
  });
  it("works a name out from the file's own", () => {
    expect(fromName("03 - Daft Punk - One More Time.mp3")).toEqual({ artist: "Daft Punk", title: "One More Time" });
    expect(fromName("my_song.flac")).toEqual({ artist: "", title: "my song" });
    expect(fromName("99 Problems.mp3")).toEqual({ artist: "", title: "99 Problems" });
  });
});
