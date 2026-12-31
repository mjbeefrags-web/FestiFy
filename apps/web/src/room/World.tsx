/** The place the app is standing in. A song brings its own; the festival and the dreams have theirs; the pages in between are a black room. */
import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router";
import { create } from "zustand";
import { dreamKey } from "../dream/match";
import { isPhone } from "../festival/prefs";
import { usePlayer } from "../player/store";
import { feel, useVibe } from "../player/vibe";
import { onFrame, still } from "./frame";
import { type Place, PLACES, placeOf, suits } from "./places";
import { openStill, type Still } from "./still";
import { colourOf, css } from "./vivid";

const MEMORY = 6;
const tonight = PLACES[Math.floor(Date.now() / 86_400_000) % 6];
export const useRoom = create<{ place: Place; recent: string[]; go(place: Place): void }>((set, get) => ({
  place: tonight, recent: [],
  go(place) { const s = get(); if (s.place.key !== place.key) set({ place, recent: [s.place.key, ...s.recent].slice(0, MEMORY) }); },
}));

/** Light the room in the cover's colour, and stand somewhere that goes with it. */
function useSongsPlace(): void {
  const art = usePlayer((s) => s.current?.art ?? ""), key = usePlayer((s) => s.current?.key);
  useEffect(() => {
    const song = usePlayer.getState().current;
    if (!song) return;
    let on = true;
    const world = dreamKey(song), { go, recent, place } = useRoom.getState();
    if (world && PLACES.some((p) => p.key === world)) go(placeOf(world)); // this song has a world of its own
    void (art ? colourOf(art) : Promise.resolve(null)).then((c) => {
      if (!on) return;
      document.body.style.setProperty("--glow", c ? css(c) : "rgb(153 166 199)");
      if (!world && c) go(suits(c, [place.key, ...recent]));
    });
    return () => { on = false; };
  }, [key, art]);
}

const front = new Set<HTMLElement>();
/** The page scrolled: the place falls away behind it. */
export function fadeWorld(top: number): void { for (const el of front) el.style.opacity = String(Math.max(0, 1 - top / (innerHeight * 0.85))); }

const OF_PAGE: Record<string, string> = { "/festival": "slam", "/dream": "maria-im-drunk" };

export function World() {
  useSongsPlace();
  const { pathname } = useLocation(), mine = useRoom((s) => s.place), motion = useVibe((s) => s.motion);
  const place = OF_PAGE[pathname] ? placeOf(OF_PAGE[pathname]) : mine;
  const near = pathname === "/" ? "home" : pathname === "/search" || OF_PAGE[pathname] ? "page" : "away";
  const box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), alive = useRef<Still | null>(null);
  const [drawn, setDrawn] = useState(true);

  useEffect(() => {
    const el = box.current!, c = canvas.current;
    front.add(el);
    if (!c) return () => { front.delete(el); };
    const s = alive.current = openStill(c);
    if (!s) { setDrawn(false); return () => { front.delete(el); }; }
    const lean = { x: 0, y: 0 }, follow = (e: PointerEvent) => { if (e.pointerType === "mouse") { lean.x = e.clientX / innerWidth - 0.5; lean.y = 0.5 - e.clientY / innerHeight; } };
    addEventListener("pointermove", follow, { passive: true });
    let bass = 0;
    const stop = onFrame(c, (dt) => {
      if (el.dataset.near === "away" || el.style.opacity === "0") return;
      bass += (feel().bass - bass) * Math.min(1, dt * 7);
      s.draw(dt, bass, lean, still || useVibe.getState().motion === "off");
    }, isPhone ? 30 : 0);
    const lost = (e: Event) => { e.preventDefault(); setDrawn(false); };
    c.addEventListener("webglcontextlost", lost);
    return () => { stop(); front.delete(el); removeEventListener("pointermove", follow); c.removeEventListener("webglcontextlost", lost); alive.current = null; };
  }, [drawn]);
  useEffect(() => { alive.current?.show(place.src); }, [place, drawn]);

  return (
    <div className="world" ref={box} data-near={near} data-motion={motion} aria-hidden="true">
      {drawn ? <canvas ref={canvas} /> : <img key={place.key} src={place.src} alt="" />}
      <span className="worldShade" />
    </div>
  );
}
