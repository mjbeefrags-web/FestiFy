/** Through a door: into the festival, or down into a dream. The real ones. */
import { useNavigate } from "react-router";
import { queryClient, keys, useLibrary } from "../api/hooks";
import type { Library } from "../api/client";
import { dreamKey, dreamOf } from "../dream/match";
import { PAGE, useEnterDream, warmDream } from "../dream/open";
import { openFestival, warmFestival } from "../festival/prefs";
import { playTracks } from "../lib/actions";
import { lineup } from "../lib/lineup";
import { fromTrack, usePlayer } from "../player/store";
import type { Place } from "./places";

const library = () => queryClient.getQueryData<Library>(keys.library)?.songs ?? [];
const stage = () => openFestival(() => usePlayer.getState().setStage(true));

/** Into the crowd. If nothing is on, your biggest act walks out first. False when there is nobody to play. */
export function walkIn(): boolean {
  if (!usePlayer.getState().current) {
    const top = lineup(library())[0];
    if (!top) return false;
    playTracks(top.songs, 0, { label: `${top.name}'s set`, url: "/festival", shuffle: true });
  }
  stage();
  return true;
}

/** Go through this door. `from` is what was pressed, so you go in from there. */
export function useDoor(): (place: Place, from?: Element | null) => void {
  const navigate = useNavigate(), enter = useEnterDream();
  return (place, from = null) => {
    if (place.kind === "pit") { if (!walkIn()) navigate("/festival"); return; }
    const songs = dreamOf(library()), has = songs.find((s) => dreamKey(s) === place.key);
    if (has) enter(from, has.art, songs.map(fromTrack), place.key); else navigate(PAGE);
  };
}
export const warmDoor = (place: Place) => (place.kind === "pit" ? warmFestival() : warmDream());

/** Inside whatever is playing: its own world if it has one, the festival if not. */
export function useStepInside(): { dream: boolean; warm(): void; now(): void } {
  const world = usePlayer((s) => dreamKey(s.current)), enter = useEnterDream(), { data } = useLibrary();
  if (!world) return { dream: false, warm: warmFestival, now: stage };
  return { dream: true, warm: warmDream, now: () => { const songs = dreamOf(data?.songs ?? []); if (songs.length) enter(null, usePlayer.getState().current?.art ?? "", songs.map(fromTrack)); else stage(); } };
}
