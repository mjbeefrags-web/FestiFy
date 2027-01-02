/** A headline whose letters swell until every line is exactly as wide as the room it has. */
import { useLayoutEffect, useRef, useState } from "react";
import { type Row, stack } from "./fit";

let ruler: HTMLSpanElement | null = null;
/** How wide these words are in the display face, in pixels. */
export function measure(text: string, size: number, stretch: number): number {
  if (!ruler) { ruler = document.createElement("span"); ruler.className = "swellRuler"; ruler.setAttribute("aria-hidden", "true"); document.body.append(ruler); }
  if (ruler.textContent !== text) ruler.textContent = text;
  ruler.style.fontSize = `${size}px`; ruler.style.fontStretch = `${stretch}%`;
  return ruler.offsetWidth;
}

/** Once the display face is really here. `fonts.ready` alone can answer before anything has asked for it. */
export const faceReady = (el: Element): Promise<unknown> => document.fonts ? document.fonts.load(getComputedStyle(el).font).then(() => document.fonts.ready).catch(() => undefined) : Promise.resolve();

/** `most` is the tallest the letters may get, in pixels: on a computer and on a phone. */
export function Swell({ text, most = [128, 74], className = "" }: { text: string; most?: [number, number]; className?: string }) {
  const ref = useRef<HTMLHeadingElement>(null), [rows, setRows] = useState<Row[]>([]);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    let wide = 0;
    const fit = () => { const w = el.clientWidth; if (!w) return; wide = w; setRows(stack(text, w - 4, innerWidth < 901 ? most[1] : most[0], measure)); };
    fit();
    void faceReady(el).then(fit);
    const watch = new ResizeObserver(() => { if (Math.abs(el.clientWidth - wide) > 1) fit(); });
    watch.observe(el);
    return () => watch.disconnect();
  }, [text, most[0], most[1]]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <h1 ref={ref} className={`swell ${className}`}>
      {rows.length ? rows.map((r, i) => <span key={i} style={{ fontSize: r.size, fontStretch: `${r.stretch}%` }}>{r.text}{i < rows.length - 1 ? " " : ""}</span>) : text}
    </h1>
  );
}
