/** The line. You write on it to find something, it turns into the song that's playing, and what's under it is how far in you are. */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { Icon } from "../components/Icon";
import { ArtistLink } from "../components/tracks";
import { useVisitor } from "../components/Visitor";
import { setLiked } from "../lib/actions";
import { mmss } from "../lib/format";
import { seek } from "../player/engine";
import { usePlayer } from "../player/store";
import { useStepInside } from "./enter";
import { fitLine, spoken } from "./fit";
import { faceReady, measure } from "./Swell";

export function Line({ home }: { home: boolean }) {
  const navigate = useNavigate(), [params] = useSearchParams();
  const urlQ = home ? "" : params.get("q") ?? "";
  const [value, setValue] = useState(urlQ), lastUrlQ = useRef(urlQ);
  const input = useRef<HTMLInputElement>(null), visitor = useVisitor();
  const song = usePlayer((s) => s.current), playing = home && song;
  const words = value || (playing ? spoken(song.title) : home ? "Play me something" : "Song, artist or album");

  // Follow the address only when its query really changes (a chip, Back). navigate() runs in a transition,
  // so following it on every render would wipe what was typed meanwhile.
  useEffect(() => {
    if (urlQ === lastUrlQ.current) return;
    lastUrlQ.current = urlQ;
    setValue((v) => (v.trim() === urlQ.trim() ? v : urlQ));
  }, [urlQ]);
  const go = (q: string) => { lastUrlQ.current = q; navigate(q ? `/search?q=${encodeURIComponent(q)}` : "/search", { replace: !home }); };
  // search as you write; it replaces the address, so Back leaves the search
  useEffect(() => {
    const q = value.trim();
    if ((home && !q) || (!home && q === lastUrlQ.current.trim())) return;
    const t = setTimeout(() => go(q), 320);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  useLayoutEffect(() => {
    const el = input.current;
    if (!el) return;
    let wide = 0;
    const fit = () => {
      wide = el.clientWidth;
      const phone = innerWidth < 901, tall = home ? (phone ? Math.min(82, innerHeight * 0.105) : Math.min(168, innerHeight * 0.185)) : phone ? 56 : 96;
      const { size, stretch } = fitLine((s, w) => measure(words, s, w), wide * 0.985, tall, 24);
      el.style.fontSize = `${size}px`; el.style.fontStretch = `${stretch}%`;
    };
    fit();
    void faceReady(el).then(fit);
    const watch = new ResizeObserver(() => { if (Math.abs(el.clientWidth - wide) > 1) fit(); });
    watch.observe(el);
    return () => watch.disconnect();
  }, [words, home]);

  return (
    <section className="line" data-home={home || undefined}>
      <form role="search" onSubmit={(e) => { e.preventDefault(); go(value.trim()); input.current?.blur(); }}>
        <label className="visuallyHidden" htmlFor="search">Search songs, albums and artists, or paste a link</label>
        <input id="search" ref={input} type="search" enterKeyHint="search" autoComplete="off" autoCorrect="off" spellCheck={false} value={value} placeholder={words}
          onChange={(e) => setValue(e.target.value)} onFocus={() => { if (home) navigate("/search"); }} />
      </form>
      {playing ? <Rail /> : <span className="lineUnder" aria-hidden="true" />}
      {home && (playing ? <Under /> : <p className="lineHint">{visitor ? "Write any name, or press a door on the wall. It plays, and the place around you changes with it." : "Write a name, or press a cover on your wall. It plays, and the place around you changes with it."}</p>)}
    </section>
  );
}

/** Under the title: how far in. */
function Rail() {
  const time = usePlayer((s) => s.time), duration = usePlayer((s) => s.duration), [at, setAt] = useState<number | null>(null);
  const shown = at ?? time, drop = () => { if (at !== null) { seek(at); setAt(null); } };
  return (
    <input className="lineRail" type="range" min={0} max={duration || 1} step={0.1} value={Math.min(shown, duration || 1)} disabled={!duration} aria-label="Position in the song"
      aria-valuetext={`${mmss(shown)} of ${mmss(duration)}`} style={{ ["--fill" as string]: `${duration ? (shown / duration) * 100 : 0}%` }}
      onChange={(e) => setAt(Number(e.target.value))} onPointerUp={drop} onKeyUp={drop} />
  );
}

function Under() {
  const song = usePlayer((s) => s.current)!, time = usePlayer((s) => s.time), duration = usePlayer((s) => s.duration), step = useStepInside();
  return (
    <div className="lineDeck">
      <span className="lineWho"><ArtistLink name={song.artist} /><span className="lineTime">{mmss(time)} of {mmss(duration)}</span></span>
      {song.id && (
        <button type="button" className="iconBtn round likeBtn" aria-pressed={song.liked} aria-label={song.liked ? "Remove from Liked songs" : "Save to Liked songs"}
          onClick={() => void setLiked({ id: song.id!, title: song.title }, !song.liked)}><Icon name="heart" className="icon off" /><Icon name="heart-fill" className="icon on" /></button>
      )}
      <button type="button" className="btn primary" onPointerEnter={step.warm} onFocus={step.warm} onClick={step.now}><Icon name={step.dream ? "moon" : "tent"} />Step inside</button>
    </div>
  );
}
