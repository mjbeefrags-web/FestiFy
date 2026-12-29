/** The way into the dream, for the pages that have a cover to go through. No three.js in here. */
import { useLocation, useNavigate } from "react-router";
import { create } from "zustand";
import { toggle } from "../player/engine";
import { usePlayer, type Playable } from "../player/store";
import { dreamKey } from "./match";
import { insideNow } from "./visit";

interface Way { /** Where on the screen the cover was when it was pressed. */ from: { x: number; y: number; size: number } | null; art: string; /** The visit somebody asked for (visit.ts). None after a reload, so a page never falls in by itself. */ visit: string | null }
export const useWay = create<Way>(() => ({ from: null, art: "", visit: null }));

export const LABEL = "Rodeo", PAGE = "/dream";
/** Fetch the journey while the pointer is still on its way to the button. */
export function warmDream(): void { void import("./Dream"); void import("./draw/journey"); }

/** Plays the album from this song. */
export function playDream(list: Playable[], key?: string): void {
  usePlayer.getState().playList(list, Math.max(0, list.findIndex((s) => dreamKey(s) === key)), { label: LABEL, url: PAGE, shuffle: false });
}

/** Through the cover. If a song from the album is on already it stays on: you arrive in the middle of it. */
export function useEnterDream(): (cover: Element | null, art: string, list: Playable[], key?: string) => void {
  const navigate = useNavigate(), at = useLocation();
  return (cover, art, list, key) => {
    const was = useWay.getState().visit, visit = Math.random().toString(36).slice(2);
    const s = usePlayer.getState(), r = cover?.getBoundingClientRect();
    if (key || !dreamKey(s.current)) playDream(list, key); else if (!s.playing) toggle();
    s.setStage(false); useWay.setState({ from: r && r.width > 0 ? { x: r.left + r.width / 2, y: r.top + r.height / 2, size: r.width } : null, art, visit });
    navigate(at.pathname + at.search, { state: { dream: visit }, replace: insideNow(at.state, was) }); // so that Back is the way out, on a phone too
  };
}
