/** The wall: your covers, hung on a curve you stand inside. Drag it, press one, it plays and lights the room. Some of them are doors. */
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Icon } from "../components/Icon";
import { coverAt } from "../lib/cover";
import { feel, useVibe } from "../player/vibe";
import { onFrame, still, wake } from "./frame";
import { cellAt, hang, nearest, stand } from "./hang";

export interface Hanging {
  key: string; art?: string | null; title: string; sub: string;
  /** Says what pressing it does, for people who can't see it. */ says: string;
  /** A way into one of Festi's own places. */ door?: boolean;
  press(from: HTMLElement): void;
  warm?(): void;
  menu?(at: { x: number; y: number }): void;
}

interface Tile { el: HTMLButtonElement; col: number; row: number; lit: number }
/** How bright a cover hangs when no light is on it. */
const DIM = 0.34, DOOR = 0.62;
/** Covers a second it wanders along by itself while music plays. */
const DRIFT = 0.05;

export function Wall({ items, doors, isOn, now, label }: { items: Hanging[]; doors: Hanging[]; isOn(key: string): boolean; /** Changes when the song does. */ now: string; label: string }) {
  const box = useRef<HTMLDivElement>(null), said = useRef<HTMLParagraphElement>(null);
  const [room, setRoom] = useState({ w: 0, h: 0 }), [first, setFirst] = useState(0), [spot, setSpot] = useState({ col: 0, row: 0 });
  const phone = room.w < 700, gap = phone ? 8 : 12;
  const rows = Math.max(1, Math.round(room.h / ((phone ? 122 : 186) + gap))), side = Math.min(phone ? 168 : 250, room.h / rows / 0.9 - gap), step = side + gap;
  const wide = Math.ceil((room.w * 1.2) / step) + 2;
  const wall = useMemo(() => hang(items, doors, rows, wide + 1), [items, doors, rows, wide]);
  const cols = useRef(new Map<number, HTMLDivElement>()), tiles = useRef(new Map<string, Tile>());
  /** Where you stand, in columns, and everything that moves you. */
  const me = useRef({ at: 0, speed: 0, aim: null as number | null, drag: null as { x: number; id: number } | null, moved: 0, light: { x: 0, y: 0 }, hand: null as { x: number; y: number } | null, first: 0, over: "" });
  const live = useRef({ wall, isOn, step, room, wide, rows, side });
  live.current = { wall, isOn, step, room, wide, rows, side };

  useLayoutEffect(() => {
    const el = box.current!, fit = () => setRoom((r) => (r.w === el.clientWidth && r.h === el.clientHeight ? r : { w: el.clientWidth, h: el.clientHeight }));
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  // what's playing comes to the middle
  useEffect(() => {
    const at = nearest(live.current.wall, (c) => live.current.isOn(c.key), me.current.at);
    if (at) { me.current.aim = at.col; wake(); }
  }, [now, wall]);

  useEffect(() => {
    const draw = (dt: number) => {
      const m = me.current, { wall: w, isOn: on, step: c, room: r, wide: n, rows: high, side: s } = live.current;
      if (!r.w || !w.cols) return;
      const calm = still || useVibe.getState().motion !== "alive", { bass } = feel();
      if (!m.drag) {
        m.at += m.speed * dt; m.speed *= Math.exp(-dt * 3.2);
        if (m.aim !== null) { m.at += (m.aim - m.at) * (still ? 1 : Math.min(1, dt * 3.4)); if (Math.abs(m.aim - m.at) < 0.004) m.aim = null; }
        else if (!calm && !m.hand && Math.abs(m.speed) < 0.2 && !tilesOn()) m.at += dt * DRIFT;
      }
      const to = m.hand ?? { x: 0, y: 0 }, follow = Math.min(1, dt * 7);
      m.light.x += (to.x - m.light.x) * follow; m.light.y += (to.y - m.light.y) * follow;
      const base = Math.floor(m.at - n / 2) + 1;
      if (base !== m.first) { m.first = base; setFirst(base); }
      for (const [col, el] of cols.current) {
        const x = (col - m.at) * c, p = stand(x, r.w);
        el.style.transform = `translate3d(${x.toFixed(1)}px,0,${p.z.toFixed(1)}px) rotateY(${p.turn.toFixed(2)}deg)`;
      }
      let best = "", most = 0;
      for (const [id, t] of tiles.current) {
        const x = (t.col - m.at) * c, y = (t.row - (high - 1) / 2) * c, cell = cellAt(w, t.col, t.row), playing = on(cell.key);
        const near = Math.exp(-((x - m.light.x) ** 2 + (y - m.light.y) ** 2) / (s * s * 2.4)), want = playing ? 1 : Math.min(1, (cell.door ? DOOR : DIM) + near * 0.8);
        // the lights come up from the middle outwards when you walk in
        const lit = t.lit + (want - t.lit) * Math.min(1, dt * (still ? 60 : 5 / (1 + Math.abs(x) / 700)));
        if (Math.abs(lit - t.lit) > 0.002) { t.lit = lit; t.el.style.setProperty("--lit", lit.toFixed(3)); }
        const lift = playing ? 46 + (calm ? 0 : bass * 16) : near * 22;
        t.el.style.transform = `translateZ(${lift.toFixed(1)}px)`;
        if (near > most) { most = near; best = id; }
      }
      if (best !== m.over) { m.over = best; say(best); }
    };
    const tilesOn = () => { for (const t of tiles.current.values()) if (live.current.isOn(cellAt(live.current.wall, t.col, t.row).key)) return true; return false; };
    const say = (id: string) => {
      const t = tiles.current.get(id), el = said.current;
      if (!t || !el) return;
      const cell = cellAt(live.current.wall, t.col, t.row);
      el.replaceChildren(Object.assign(document.createElement("b"), { textContent: cell.title }), Object.assign(document.createElement("span"), { textContent: cell.sub }));
    };
    return onFrame(box.current!, draw);
  }, []);

  const hand = (e: PointerEvent) => { const r = box.current!.getBoundingClientRect(); me.current.hand = { x: e.clientX - r.left - r.width / 2, y: e.clientY - r.top - r.height / 2 }; };
  const down = (e: PointerEvent) => { if (e.button) return; const m = me.current; m.drag = { x: e.clientX, id: e.pointerId }; m.moved = 0; m.speed = 0; m.aim = null; hand(e); };
  const move = (e: PointerEvent) => {
    const m = me.current;
    if (e.pointerType === "mouse" || m.drag) hand(e);
    if (!m.drag || m.drag.id !== e.pointerId) return;
    const dx = e.clientX - m.drag.x;
    m.moved += Math.abs(dx); m.drag.x = e.clientX;
    if (m.moved > 6) { box.current!.setPointerCapture(e.pointerId); box.current!.dataset.dragging = ""; }
    m.at -= dx / step; m.speed = Math.max(-14, Math.min(14, (-dx / step) * 50));
  };
  const up = (e: PointerEvent) => { const m = me.current; m.drag = null; delete box.current!.dataset.dragging; if (e.pointerType !== "mouse") m.hand = null; };

  // sideways on a trackpad walks along it; up and down still scrolls the page
  useEffect(() => {
    const el = box.current!, wheel = (e: WheelEvent) => {
      const by = e.shiftKey ? e.deltaY || e.deltaX : e.deltaX;
      if (Math.abs(by) < Math.abs(e.shiftKey ? 0 : e.deltaY)) return;
      e.preventDefault(); me.current.aim = null; me.current.at += by / live.current.step; wake();
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, []);

  const walk = (dx: number, dy: number) => {
    const m = me.current, row = Math.max(0, Math.min(rows - 1, spot.row + dy)), from = cols.current.has(spot.col) ? spot.col : Math.round(m.at), col = from + dx;
    setSpot({ col, row }); m.aim = col; m.speed = 0; wake();
    requestAnimationFrame(() => requestAnimationFrame(() => tiles.current.get(`${col}:${row}`)?.el.focus({ preventScroll: true })));
  };
  const keys = (e: KeyboardEvent) => {
    const go = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[e.key];
    if (go && !e.shiftKey) { e.preventDefault(); e.stopPropagation(); walk(...go); } // here they walk along the wall; everywhere else they move the song
    if (e.key === " ") e.stopPropagation();
  };
  const here = cols.current.has(spot.col) && spot.row < rows ? spot : { col: first + Math.floor(wide / 2), row: 0 }; // the one Tab lands on is always on the screen

  return (
    <div className="wallRoom">
      <div className="wall" ref={box} role="group" aria-label={`${label}. Arrow keys walk along it.`} style={{ ["--side" as string]: `${side}px`, ["--hang" as string]: `${gap}px` }}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={() => { if (!me.current.drag) me.current.hand = null; }} onKeyDown={keys}
        onClickCapture={(e) => { if (me.current.moved > 6 && e.detail) { e.preventDefault(); e.stopPropagation(); } }}>
        {room.w > 0 && wall.cols > 0 && Array.from({ length: wide }, (_, i) => first + i).map((col) => (
          <div className="wallCol" key={col} ref={(el) => { if (!el) return; cols.current.set(col, el); return () => { cols.current.delete(col); }; }}>
            {Array.from({ length: rows }, (_, row) => {
              const cell = cellAt(wall, col, row);
              return <Cover key={`${row}${cell.key}`} cell={cell} on={isOn(cell.key)} tab={here.col === col && here.row === row} col={col} row={row} tiles={tiles.current} onFocus={() => { setSpot({ col, row }); }} />;
            })}
          </div>
        ))}
      </div>
      <p className="wallSaid" ref={said} aria-hidden="true" />
    </div>
  );
}

const Cover = memo(function Cover({ cell, on, tab, col, row, tiles, onFocus }: { cell: Hanging; on: boolean; tab: boolean; col: number; row: number; tiles: Map<string, Tile>; onFocus(): void }) {
  const [failed, setFailed] = useState(false), ref = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    const id = `${col}:${row}`, tile = { el: ref.current!, col, row, lit: 0 };
    tiles.set(id, tile);
    return () => { if (tiles.get(id) === tile) tiles.delete(id); };
  }, [col, row, tiles]);
  return (
    <button ref={ref} type="button" className="cover" data-on={on || undefined} data-door={cell.door || undefined} tabIndex={tab ? 0 : -1} aria-label={cell.says} onFocus={onFocus}
      onPointerEnter={cell.warm} onClick={(e) => cell.press(e.currentTarget)} onContextMenu={(e) => { if (!cell.menu) return; e.preventDefault(); cell.menu({ x: e.clientX, y: e.clientY }); }}>
      {cell.art && !failed ? <img src={coverAt(cell.art, 320)} alt="" draggable={false} decoding="async" onError={() => setFailed(true)} /> : <span className="coverName">{cell.title}</span>}
      {cell.door && <span className="doorName"><Icon name={cell.title === "Festival" ? "tent" : "moon"} />{cell.title}</span>}
    </button>
  );
}, (a, b) => a.cell === b.cell && a.on === b.on && a.tab === b.tab && a.col === b.col && a.row === b.row);
