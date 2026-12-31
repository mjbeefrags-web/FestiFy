import { afterEach, describe, expect, it, vi } from "vitest";
import type { ArtistPage, CatalogAlbumDetail, CatalogSearch, Lyrics, SystemInfo } from "../api/client";
import { askAlone, forget } from "./alone";

const song = (id: number, trackName: string, artistName = "Travis Scott", more = {}) => ({ wrapperType: "track", kind: "song", trackId: id, trackName, artistName, collectionId: 7, collectionName: "Rodeo", artworkUrl100: "https://x/100x100bb.jpg", trackTimeMillis: 262_000, trackNumber: id, releaseDate: "2015-09-04T07:00:00Z", previewUrl: "https://p/1.m4a", trackExplicitness: "explicit", ...more });
const record = (id: number, collectionName: string, more = {}) => ({ wrapperType: "collection", collectionType: "Album", collectionId: id, collectionName, artistName: "Travis Scott", artworkUrl100: "https://x/100x100bb.jpg", trackCount: 14, releaseDate: "2015-09-04T07:00:00Z", ...more });
let asked: URL[] = [];
/** The world outside: what each address answers. Undefined is no connection. */
function world(answer: (u: URL) => unknown) {
  asked = [];
  vi.stubGlobal("fetch", vi.fn(async (at: string) => {
    const u = new URL(at); asked.push(u); const said = answer(u);
    if (said === undefined) throw new TypeError("Failed to fetch");
    return typeof said === "number" ? new Response("{}", { status: said }) : new Response(JSON.stringify(said));
  }));
}
afterEach(() => { vi.unstubAllGlobals(); forget(); });

describe("the web app with no server behind it", () => {
  it("says it is a visitor's, with nothing a station would have", async () => {
    expect(await askAlone("/system")).toMatchObject({ access: "guest", downloads: false, feedback: false, lan_urls: [] } satisfies Partial<SystemInfo>);
  });
  it("searches songs and albums", async () => {
    world((u) => ({ results: u.searchParams.get("entity") === "album" ? [record(7, "Rodeo"), { ...record(8, "x"), collectionType: "Compilation" }] : [song(3, "Antidote")] }));
    const found = await askAlone("/catalog/search?q=antidote%20travis") as CatalogSearch;
    expect(found.songs).toEqual([{ key: "itunes:3", source: "apple", title: "Antidote", artist: "Travis Scott", album: "Rodeo", album_artist: "Travis Scott", album_id: "itunes:7", artwork: "https://x/600x600bb.jpg", artwork_small: "https://x/120x120bb.jpg", duration: 262, track_number: 3, year: 2015, preview: "https://p/1.m4a", explicit: true, popularity: 0, owned: false }]);
    expect(found.albums).toMatchObject([{ key: "itunes:7", title: "Rodeo", track_count: 14, year: 2015 }]);
    expect(asked.every((u) => u.searchParams.get("term") === "antidote travis")).toBe(true);
  });
  it("never says media=music, which sends an iPhone off to its Music app", async () => {
    world(() => ({ results: [song(1, "A")] })); await askAlone("/catalog/search?q=a"); await askAlone("/catalog/search?q=b");
    expect(asked.some((u) => u.searchParams.has("media"))).toBe(false);
  });
  it("puts the original before remixes and covers, and one song once", async () => {
    world((u) => ({ results: u.searchParams.get("entity") === "album" ? [] : [song(1, "Antidote (Remix)"), song(2, "Antidote"), song(3, "Antidote"), song(4, "Antidote (Piano)", "Somebody")] }));
    expect((await askAlone("/catalog/search?q=antidote") as CatalogSearch).songs.map((s) => s.key)).toEqual(["itunes:2", "itunes:1", "itunes:4"]);
  });
  it("asks once for the same thing, and again after it failed", async () => {
    let up = false; world(() => (up ? { results: [song(1, "A")] } : undefined));
    await expect(askAlone("/catalog/search?q=a")).rejects.toThrow(/catalog/i);
    up = true; expect((await askAlone("/catalog/search?q=a") as CatalogSearch).songs).toHaveLength(1);
    const n = asked.length; await askAlone("/catalog/search?q=a"); expect(asked).toHaveLength(n);
  });
  it("opens an album", async () => {
    world((u) => ({ results: u.searchParams.get("id") === "7" ? [record(7, "Rodeo"), song(1, "Pornography"), song(2, "Oh My")] : [] }));
    const a = await askAlone("/catalog/albums/itunes%3A7") as CatalogAlbumDetail;
    expect(a).toMatchObject({ title: "Rodeo", duration: 524 }); expect(a.tracks.map((t) => t.title)).toEqual(["Pornography", "Oh My"]);
    await expect(askAlone("/catalog/albums/itunes%3A9")).rejects.toMatchObject({ status: 404 });
  });
  it("reads an Apple link, and says plainly which ones need the app", async () => {
    world((u) => ({ results: u.searchParams.get("id") === "3" ? [song(3, "Antidote")] : [record(7, "Rodeo"), song(1, "Pornography")] }));
    const ask = (l: string) => askAlone(`/catalog/search?q=${encodeURIComponent(l)}`) as Promise<CatalogSearch>;
    expect(await ask("https://music.apple.com/us/album/rodeo/7?i=3")).toMatchObject({ link: { type: "track" }, songs: [{ title: "Antidote" }] });
    expect(await ask("https://music.apple.com/us/album/rodeo/7")).toMatchObject({ link: { type: "album", name: "Rodeo", album_key: "itunes:7" } });
    expect(await ask("https://youtu.be/abc")).toMatchObject({ link: { type: "youtube" }, songs: [] });
    await expect(ask("https://open.spotify.com/track/abc")).rejects.toThrow(/Festi app/);
    await expect(ask("https://music.apple.com.evil.example/album/x/7")).rejects.toThrow();
  });
  it("opens an artist by exactly that name, or the first of several", async () => {
    world((u) => { const e = u.searchParams.get("entity"); return { results: e === "musicArtist" ? [{ artistName: "Travis Scott Tribute", artistId: 1 }, ...(u.searchParams.get("term") === "Travis Scott" ? [{ artistName: "Travis Scott", artistId: 2 }] : [])] : e === "album" ? [{ wrapperType: "artist" }, record(7, "Rodeo"), record(9, "UTOPIA", { releaseDate: "2023-07-28" }), record(10, "Antidote - Single")] : [{ wrapperType: "artist" }, song(3, "Antidote"), song(4, "Antidote"), song(5, "90210")] }; });
    const a = await askAlone("/catalog/artist?name=Travis%20Scott%20%26%20Drake") as ArtistPage;
    expect(a).toMatchObject({ name: "Travis Scott", fans: 0, sources: ["apple"], library: [] });
    expect(a.songs.map((s) => [s.title, s.ranks])).toEqual([["Antidote", { apple: 1 }], ["90210", { apple: 2 }]]);
    expect(a.albums.map((x) => x.title)).toEqual(["UTOPIA", "Rodeo"]); expect(a.picture).toContain("600x600");
    await expect(askAlone("/catalog/artist?name=Nobody")).rejects.toMatchObject({ status: 404 });
  });
  it("finds the words, timed to a recording of about this length", async () => {
    world((u) => (u.pathname.endsWith("/get") ? 404 : [{ duration: 300, syncedLyrics: "[00:01.00]far" }, { duration: 263, syncedLyrics: "[00:01.00]near" }]));
    expect(await askAlone("/lyrics?title=Antidote%20(feat.%20X)&artist=T&album=Your%20songs&duration=262")).toEqual({ synced: "[00:01.00]near", plain: "", instrumental: false } satisfies Lyrics);
    expect(asked[1].searchParams.get("track_name")).toBe("Antidote");
    world(() => [{ duration: 20, syncedLyrics: "[00:01.00]no", plainLyrics: "words" }].slice(0, 1)); forget();
    expect(await askAlone("/lyrics?title=B&artist=T&album=&duration=262")).toEqual({ synced: "", plain: "words", instrumental: false });
  });
  it("has nothing else", async () => { await expect(askAlone("/shows/1")).rejects.toMatchObject({ status: 404 }); });
});
