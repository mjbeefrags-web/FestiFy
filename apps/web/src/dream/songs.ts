/** The album as this station can play it: your own files first, and the ones you don't have from the catalogue. */
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { api, type CatalogSong, type Track } from "../api/client";
import { keys, useCatalogSearch, useLibrary, useSystem } from "../api/hooks";
import { playableOf } from "../lib/stream";
import { fromTrack, type Playable } from "../player/store";
import { dreamKey, dreamOf, together } from "./match";
import { RODEO } from "./rodeo";

const asPlayable = (s: Track | CatalogSong, full: boolean): Playable | null => "src" in s ? fromTrack(s) : playableOf(s, full);

export function useRodeo(): { list: Playable[]; have: Set<string>; art: string; loading: boolean; /** Some of it is only 30 seconds long here. */ clips: boolean } {
  const lib = useLibrary(), full = useSystem().data?.downloads ?? true, mine = useMemo(() => dreamOf(lib.data?.songs ?? []), [lib.data]);
  const short = lib.isSuccess && mine.length < RODEO.length, search = useCatalogSearch(short ? "Travis Scott Rodeo" : "");
  const best = search.data?.albums.filter((a) => /travis scott/i.test(a.artist) && /^rodeo\b/i.test(a.title)).sort((a, b) => b.track_count - a.track_count)[0];
  const album = useQuery({ queryKey: keys.catalogAlbum(best?.key ?? ""), queryFn: () => api.catalogAlbum(best!.key), enabled: !!best, staleTime: 300_000 });
  return useMemo(() => {
    const list = together<Track, CatalogSong>(mine, album.data?.tracks ?? search.data?.songs ?? []).flatMap((s) => asPlayable(s, full) ?? []);
    const own = mine.find((s) => /^rodeo\b/i.test(s.album) && !/8d/i.test(s.album) && s.art) ?? mine.find((s) => s.art);
    return { list, have: new Set(list.map((s) => dreamKey(s)!)), art: own?.art || best?.artwork || "", loading: lib.isLoading || (short && !list.length && (search.isLoading || album.isLoading)), clips: list.some((s) => s.preview) };
  }, [mine, album.data, album.isLoading, search.data, search.isLoading, best, full, lib.isLoading, short]);
}
