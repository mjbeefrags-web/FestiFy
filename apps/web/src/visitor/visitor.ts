/** The public web app's other half: a visitor's songs live in their own browser, and never go to the server. */
import type { ArtistPage, Lyrics, Track } from "../api/client";
import { empty, Missing, Shelf, type NewSong, type State } from "./shelf";
import { fromName, headOf, readTags } from "./tags";

interface Kept { file: Blob; art?: Blob }
type Ask = (path: string) => Promise<unknown>;

const wait = <T>(r: IDBRequest<T>): Promise<T> => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error ?? new Error("The browser's storage didn't answer.")); });

/** Nothing here fails for want of storage: a private window simply forgets when it closes. */
async function openBox(): Promise<IDBDatabase | null> {
  try {
    const r = indexedDB.open("festi-visitor", 1);
    r.onupgradeneeded = () => { r.result.createObjectStore("files"); r.result.createObjectStore("shelf"); };
    return await wait(r);
  } catch { return null; }
}

function secondsOf(file: Blob): Promise<number | null> {
  return new Promise((done) => {
    const a = new Audio(), url = URL.createObjectURL(file), end = (n: number | null) => { clearTimeout(late); a.removeAttribute("src"); URL.revokeObjectURL(url); done(n); }, late = setTimeout(() => end(null), 8000);
    a.preload = "metadata"; a.onloadedmetadata = () => end(isFinite(a.duration) ? a.duration : null); a.onerror = () => end(-1); a.src = url;
  });
}

export interface Visitor { answer(method: string, path: string, body?: Record<string, unknown>): Promise<unknown>; add(files: File[]): Promise<Track[]> }

export async function openVisitor(ask: Ask): Promise<Visitor> {
  const box = await openBox(), files = new Map<number, Kept>(), urls = new Map<string, string>(), state: State = empty();
  const store = (name: "files" | "shelf", mode: IDBTransactionMode = "readonly") => box!.transaction(name, mode).objectStore(name);
  /** What is kept, as it is now: another tab may have added to it. */
  async function load(): Promise<void> {
    if (!box) return;
    const saved = await wait(store("shelf").get("all") as IDBRequest<State | undefined>); if (!saved) return;
    const s = store("files"), [ids, kept] = await Promise.all([wait(s.getAllKeys()), wait(s.getAll() as IDBRequest<Kept[]>)]);
    files.clear(); ids.forEach((id, i) => files.set(Number(id), kept[i]));
    Object.assign(state, { ...saved, songs: saved.songs.filter((x) => files.has(x.id)) }); // a browser short of room may have dropped a file
  }
  const others = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel("festi-visitor");
  others?.addEventListener("message", () => void load().catch(() => undefined));

  const url = (kind: "file" | "art", id: number): string => {
    const key = `${kind}${id}`, blob = files.get(id)?.[kind]; if (!blob) return "";
    let u = urls.get(key); if (!u) urls.set(key, u = URL.createObjectURL(blob));
    return u;
  };
  const keep = () => {
    for (const id of files.keys()) if (!state.songs.some((x) => x.id === id)) { files.delete(id); if (box) store("files", "readwrite").delete(id); }
    if (!box) return;
    const r = store("shelf", "readwrite").put(state, "all"); r.onsuccess = () => others?.postMessage("changed");
  };
  const shelf = new Shelf(state, { song: (id) => url("file", id), art: (id) => url("art", id) }, keep);
  await load().catch(() => undefined);

  return {
    async answer(method, path, body) {
      const words = method === "GET" && /^\/lyrics\/(\d+)$/.exec(path);
      if (words) {
        const t = shelf.song(Number(words[1])), about = new URLSearchParams({ title: t.title, artist: t.artist, album: t.album, duration: String(Math.round(t.duration ?? 0)) });
        return (await ask(`/lyrics?${about}`)) as Lyrics;
      }
      if (path.startsWith("/catalog/artist?")) {
        const name = new URLSearchParams(path.split("?")[1]).get("name") ?? "", library = state.songs.filter((x) => x.artist.toLowerCase().includes(name.toLowerCase())).map((x) => shelf.song(x.id));
        try { return { ...((await ask(path)) as ArtistPage), library }; } catch (e) { if (!library.length) throw e; return { name, picture: "", fans: 0, songs: [], albums: [], sources: [], library } as unknown as ArtistPage; }
      }
      return shelf.answer(method, path, body);
    },
    async add(list) {
      void navigator.storage?.persist?.().catch(() => false);
      const out: Track[] = []; let unplayable = 0;
      for (const file of list) {
        const [tags, seconds] = await Promise.all([headOf(file).then(readTags).catch(() => ({}) as ReturnType<typeof readTags>), secondsOf(file)]);
        if (seconds === -1) { unplayable++; continue; }
        const guess = fromName(file.name), title = tags.title || guess.title, artist = tags.artist || (tags.title ? "" : guess.artist);
        const song: NewSong = { title, artist, albumArtist: tags.albumArtist, album: tags.album || "Your songs", duration: seconds, number: tags.number ?? 0, year: tags.year ?? null, art: Boolean(tags.picture) };
        if (!tags.album) song.albumArtist = ""; // songs without a record all go in one place, whoever they are by
        const [track] = shelf.add([song]); if (!track) continue;
        const kept: Kept = { file, ...(tags.picture && { art: new Blob([tags.picture.bytes], { type: tags.picture.type }) }) };
        files.set(track.id, kept);
        try { if (box) await wait(store("files", "readwrite").put(kept, track.id)); } catch {
          shelf.answer("DELETE", `/tracks/${track.id}`);
          throw new Error(out.length ? `This browser is out of room. ${out.length} of ${list.length} songs were added.` : "This browser has no room for that song.");
        }
        out.push(shelf.song(track.id));
      }
      if (!out.length && unplayable) throw new Error(unplayable === 1 ? "This browser can't play that file." : "This browser can't play those files.");
      return out;
    },
  };
}
export { Missing };
