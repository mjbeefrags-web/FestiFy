import { beforeEach, describe, expect, it } from "vitest";
import type { AlbumDetail, Home, Library, LibrarySearch, Liked, Playlist, PlaylistDetail, Track } from "../api/client";
import { empty, Shelf, type NewSong } from "./shelf";

const song = (title: string, album = "Record", artist = "Somebody", more: Partial<NewSong> = {}): NewSong => ({ title, artist, album, duration: 100, number: 0, year: null, art: false, ...more });
let kept = 0, s: Shelf;
const get = <T>(path: string) => s.answer("GET", path) as T;
beforeEach(() => { kept = 0; s = new Shelf(empty(), { song: (id) => `blob:s${id}`, art: (id) => `blob:a${id}` }, () => { kept++; }); });

describe("a visitor's own library, answered in the browser", () => {
  it("starts empty and answers every page all the same", () => {
    expect(get<Home>("/home")).toMatchObject({ track_count: 0, liked_count: 0, recent: [], albums: [], playlists: [], starter: null });
    expect(get<Library>("/library")).toEqual({ albums: [], playlists: [], songs: [], liked_count: 0 });
    for (const p of ["/liked", "/playlists", "/downloads", "/recommend", "/recommend/next?limit=20", "/recommend/discover?limit=24", "/search?q=x"]) expect(s.answer("GET", p), p).toBeDefined();
  });
  it("leaves to the server what is the server's", () => {
    for (const p of ["/system", "/catalog/search?q=a", "/catalog/artist?name=b", "/lyrics?title=c"]) expect(s.answer("GET", p), p).toBeUndefined();
  });
  it("puts songs in albums, in the record's order, with one cover", () => {
    s.add([song("Two", "Record", "Somebody", { number: 2 }), song("One", "Record", "Somebody", { number: 1, art: true }), song("Else", "Other", "Nobody")]);
    const { albums, songs } = get<Library>("/library");
    expect(albums.map((a) => [a.title, a.track_count, a.duration])).toEqual([["Other", 1, 100], ["Record", 2, 200]]);
    const record = albums[1], detail = get<AlbumDetail>(`/albums/${record.id}`);
    expect(detail.tracks.map((t) => t.title)).toEqual(["One", "Two"]);
    const cover = songs.find((t) => t.title === "One")!; expect(record.art).toBe(`blob:a${cover.id}`); expect(detail.tracks[1].art).toBe(record.art);
    expect(albums[0].art).toBe(""); expect(cover.src).toBe(`blob:s${cover.id}`);
  });
  it("keeps one album together when guests are on some of its songs", () => {
    s.add([song("A", "Record", "Host", { albumArtist: "Host" }), song("B", "Record", "Host, Guest", { albumArtist: "Host" })]);
    expect(get<Library>("/library").albums).toHaveLength(1);
  });
  it("keeps songs without a record in one place, whoever they are by", () => {
    s.add([song("A", "Your songs", "One", { albumArtist: "" }), song("B", "Your songs", "Two", { albumArtist: "" })]);
    expect(get<Library>("/library").albums).toMatchObject([{ title: "Your songs", artist: "", track_count: 2 }]);
  });
  it("doesn't take the same song twice", () => {
    expect(s.add([song("A")])).toHaveLength(1); expect(s.add([song("a")])).toHaveLength(0);
    expect(get<Library>("/library").songs).toHaveLength(1);
  });
  it("finds by any word, whoever's it is", () => {
    s.add([song("Blue Night"), song("Red", "Night Drive")]);
    expect(get<LibrarySearch>("/search?q=night%20some").songs).toHaveLength(2); expect(get<LibrarySearch>("/search?q=night%20red").songs.map((t) => t.title)).toEqual(["Red"]);
  });
  it("remembers what you like and what you play", () => {
    const [a, b] = s.add([song("A"), song("B")]); kept = 0;
    expect((s.answer("PUT", `/tracks/${a.id}/like`, { liked: true }) as Track).liked).toBe(true);
    s.answer("POST", `/tracks/${b.id}/played?duration=61`);
    expect(get<Liked>("/liked").tracks.map((t) => t.title)).toEqual(["A"]);
    const home = get<Home>("/home"); expect(home.recent.map((t) => t.title)).toEqual(["B"]); expect(home.on_repeat[0].play_count).toBe(1);
    expect(kept).toBe(2);
  });
  it("gives songs back in the order asked, without the ones that are gone", () => {
    const [a, b] = s.add([song("A"), song("B")]);
    expect(get<Track[]>(`/tracks?ids=${b.id},999,${a.id}`).map((t) => t.title)).toEqual(["B", "A"]);
  });
  it("makes, fills, sorts, renames and removes playlists", () => {
    const [a, b, c] = s.add([song("A"), song("B"), song("C")]).map((t) => t.id);
    const p = s.answer("POST", "/playlists", { name: "Late", description: "", track_ids: [a, b] }) as PlaylistDetail, at = `/playlists/${p.id}`;
    s.answer("POST", `${at}/tracks`, { track_ids: [c, a] }); expect(get<PlaylistDetail>(at).tracks.map((t) => t.id)).toEqual([a, b, c]);
    s.answer("PUT", `${at}/order`, { track_ids: [c, b, a] }); s.answer("DELETE", `${at}/tracks/${b}`);
    s.answer("PATCH", at, { name: "Later" });
    expect(get<Playlist[]>("/playlists")).toMatchObject([{ name: "Later", track_count: 2, duration: 200 }]);
    s.answer("DELETE", `/tracks/${c}`); expect(get<PlaylistDetail>(at).tracks.map((t) => t.id)).toEqual([a]);
    expect(s.answer("DELETE", at)).toBeNull(); expect(get<Playlist[]>("/playlists")).toEqual([]);
  });
  it("says so when something isn't there", () => {
    expect(() => s.answer("GET", "/albums/7")).toThrow(/exist/); expect(() => s.answer("PUT", "/tracks/7/like", { liked: true })).toThrow(/exist/); expect(() => s.answer("GET", "/playlists/7")).toThrow(/exist/);
  });
  it("carries on with your other songs", () => {
    const [a] = s.add([song("A"), song("B"), song("C")]);
    const { tracks } = get<{ tracks: Track[] }>(`/recommend/next?limit=20&seed=${a.id}`); expect(tracks.map((t) => t.title).sort()).toEqual(["B", "C"]);
  });
  it("comes back the same after the browser was closed", () => {
    const [a] = s.add([song("A")]); s.answer("POST", "/playlists", { name: "P", track_ids: [a.id] });
    const again = new Shelf(JSON.parse(JSON.stringify(s.state)), { song: String, art: String }, () => undefined);
    expect((again.answer("GET", "/library") as Library).playlists[0].track_count).toBe(1);
    expect(again.add([song("B")])[0].id).toBeGreaterThan(a.id);
  });
});
