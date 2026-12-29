/**
 * Inside the dream: the picture, and the few quiet controls over it. The music is the app's own player, before, during and
 * after: this only watches it. The picture is drawn outside React; React is told when the song changes and when the
 * controls should show, and nothing else.
 */
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { Icon } from "../components/Icon";
import { isPhone, reduced, resolveQuality, useFestival, webglAvailable } from "../festival/prefs";
import { showScriptFor } from "../festival/showScript";
import { api } from "../api/client";
import { parseLrc } from "../player/lyrics";
import { coverAt } from "../lib/cover";
import { analyserIfReady, audio, seek, toggle } from "../player/engine";
import { useSound } from "../player/sound";
import { upcoming, usePlayer, type PlayerState } from "../player/store";
import { useVibe } from "../player/vibe";
import type { Journey } from "./draw/journey";
import { dreamKey, trackOf } from "./match";
import { Now } from "./now";
import { playDream, useWay } from "./open";
import { RODEO } from "./rodeo";
import { useRodeo } from "./songs";
import { stillOf } from "./stills";

const FLY = 850, REST = 3000, CARD = 6500;
const nextOf = (s: PlayerState) => s.repeat === "one" ? s.current : s.upNext[0] ?? upcoming(s)[0]?.track ?? (s.repeat === "all" ? s.context[s.order[0]] : null) ?? null;
const over = () => audio.ended && !usePlayer.getState().playing;
/** The cover's side when it stands in the middle of the screen. */
const middle = () => Math.min(innerHeight * .66, innerWidth * .78);

export default function Dream({ open, onGone }: { open: boolean; onGone: () => void }) {
  const navigate = useNavigate(), root = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), cover = useRef<HTMLImageElement>(null), veil = useRef<HTMLDivElement>(null), journey = useRef<Journey | null>(null);
  const [draws, setDraws] = useState(webglAvailable), [life, setLife] = useState(0), [stage, setStage] = useState<"coming" | "in" | "going">("coming"), [list, setList] = useState(false), [done, setDone] = useState(false);
  const [awake, wake] = useAwake(), art = useWay((s) => s.art), current = usePlayer((s) => s.current), playing = usePlayer((s) => s.playing), key = dreamKey(current), track = trackOf(key), rodeo = useRodeo();
  const left = useRef(false), leave = () => { if (!left.current) { left.current = true; navigate(-1); } }, card = useCard(current?.key ?? "", stage === "in");

  // ---- the cover comes off the page, and grows
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null, img = cover.current, { from } = useWay.getState(); root.current?.focus({ preventScroll: true });
    const behind = [...root.current?.parentElement?.children ?? []].filter((el) => el !== root.current && !el.hasAttribute("inert")); for (const el of behind) el.setAttribute("inert", ""); // Tab stays in the dream
    if (img && from && !reduced) img.animate([{ transform: `translate(${from.x - innerWidth / 2}px, ${from.y - innerHeight / 2}px) scale(${from.size / middle()})`, opacity: 1 }, { transform: "none", opacity: 1 }], { duration: FLY, easing: "cubic-bezier(.65, 0, .2, 1)", fill: "both" });
    else img?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, fill: "both" });
    veil.current?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FLY, fill: "both" });
    const t = setTimeout(() => { document.documentElement.dataset.dream = "in"; }, FLY);
    return () => { clearTimeout(t); delete document.documentElement.dataset.dream; for (const el of behind) el.removeAttribute("inert"); before?.focus?.({ preventScroll: true }); };
  }, []);

  // ---- the picture
  useEffect(() => {
    const c = canvas.current; if (!draws || !c) { const t = setTimeout(() => { fade(cover.current, 0); setStage("in"); }, FLY + 300); return () => clearTimeout(t); }
    let dead = false, raf = 0, undo = () => {}; const born = performance.now(), again = life > 0;
    const lost = (e: Event) => { e.preventDefault(); if (!dead) { if (life >= 2) setDraws(false); else setLife(life + 1); } }; c.addEventListener("webglcontextlost", lost);
    void import("./draw/journey").then(async ({ Journey, frameGap }) => {
      if (dead) return; const prefs = useFestival.getState(), quality = resolveQuality(prefs.quality), top = Math.min(devicePixelRatio || 1, quality === "low" ? 1 : quality === "medium" ? 1.25 : 1.6);
      const songOf = (k: string) => { const s = usePlayer.getState(); return [s.current, ...s.upNext, ...upcoming(s).map((u) => u.track), s.context[s.order[0]]].find((x) => x && dreamKey(x) === k); };
      const script = async (k: string) => { const song = songOf(k); return song && !song.preview ? showScriptFor(song) : null; };
      // the words are asked for when a song needs them, and nowhere kept
      const words = async (k: string) => { const song = songOf(k); if (!song?.id || song.preview || !prefs.lyrics) return null; const l = await api.lyrics(song.id); return l.synced ? parseLrc(l.synced) : null; };
      const j = new Journey(c, { phone: isPhone, gentle: reduced || useVibe.getState().motion !== "alive", photosafe: prefs.photosafe, ratio: top, script, words, clean: !prefs.vice }); journey.current = j; const now = new Now();
      (window as unknown as { chillDream: unknown }).chillDream = () => ({ ...j.now, memory: { ...j.stage.renderer.info.memory }, programs: j.stage.renderer.info.programs?.length }); // for troubleshooting from the console, like chillShow
      const fit = () => j.size(innerWidth, innerHeight); fit(); addEventListener("resize", fit); const un = useFestival.subscribe((s) => { j.photosafe = s.photosafe; });
      let last = performance.now(), waslast = false, arrived = false; const arrive = () => { if (!arrived && !dead) { arrived = true; setStage((s) => s === "coming" ? "in" : s); } }; const gap = frameGap(isPhone);
      const frame = (at: number) => {
        raf = requestAnimationFrame(frame); if (document.hidden) { last = at; return; } if (at - last < gap) return; const dt = Math.min(.2, (at - last) / 1000); last = at;
        const s = usePlayer.getState(), next = nextOf(s), graph = analyserIfReady(), ended = over(); if (ended !== waslast) { waslast = ended; setDone(ended); }
        j.frame(now.at({ song: s.current?.key ?? null, key: dreamKey(s.current), next: dreamKey(next), last: !next, time: audio.currentTime, late: graph ? (graph.context.outputLatency || 0) + (graph.context.baseLatency || 0) : 0, length: audio.duration, guess: s.current?.duration ?? null, fade: graph ? useSound.getState().crossfade : 0, playing: s.playing && !audio.paused, rate: audio.playbackRate, ended }, dt), dt); if (j.arrived) arrive();
      };
      undo = () => { removeEventListener("resize", fit); un(); cancelAnimationFrame(raf); j.dispose(); journey.current = null; };
      const hung = j.art(useWay.getState().art || null); if (!again) { await Promise.race([hung, wait(2500)]); await wait(FLY - (performance.now() - born)); if (dead) return; j.enter(middle() / innerHeight); }
      raf = requestAnimationFrame((at) => { last = at; frame(at + gap + 1); fade(c, 1, 60); if (!again) fade(cover.current, 0, 420); }); setTimeout(arrive, 9000); // the controls come up whatever happens
    }).catch(() => { if (!dead) setDraws(false); });
    return () => { dead = true; c.removeEventListener("webglcontextlost", lost); undo(); };
  }, [draws, life]);

  // ---- back out: into the cover, and the cover back to its place on the page
  useEffect(() => {
    left.current = !open; if (open) return; let dead = false; setStage("going"); setList(false);
    void (async () => {
      const j = journey.current, img = cover.current; if (j) await Promise.race([j.leave(middle() / innerHeight), wait(3200)]); if (dead) return;
      const home = document.querySelector("[data-dream-cover]")?.getBoundingClientRect(); delete document.documentElement.dataset.dream; fade(img, 1, 160); await wait(170); fade(canvas.current, 0, 60); fade(veil.current, 0, FLY * .8);
      if (img && home && home.width > 0 && home.bottom > 0 && home.top < innerHeight && !reduced) await img.animate([{ transform: "none" }, { transform: `translate(${home.left + home.width / 2 - innerWidth / 2}px, ${home.top + home.height / 2 - innerHeight / 2}px) scale(${home.width / middle()})` }], { duration: FLY, easing: "cubic-bezier(.65, 0, .2, 1)", fill: "both" }).finished.catch(() => undefined); else { fade(img, 0, 400); await wait(420); }
      if (!dead) onGone();
    })();
    return () => { dead = true; };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---- looking around, waking the controls, and the keys that would open something behind the picture
  useEffect(() => {
    const look = (e: PointerEvent) => { wake(); if (e.pointerType === "mouse" || e.buttons) journey.current?.turn(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1); };
    const rest = (e: PointerEvent) => { if (e.pointerType !== "mouse") journey.current?.turn(0, 0); };
    const press = (e: KeyboardEvent) => { wake(); if (e.key === "Escape") { e.preventDefault(); if (document.querySelector(".dreamSongs")) setList(false); else leave(); } if (e.key === "Escape" || "fqny/".includes(e.key) && !e.ctrlKey && !e.metaKey) e.stopImmediatePropagation(); };
    addEventListener("pointermove", look); addEventListener("pointerdown", look); addEventListener("pointerup", rest); addEventListener("keydown", press, true);
    return () => { removeEventListener("pointermove", look); removeEventListener("pointerdown", look); removeEventListener("pointerup", rest); removeEventListener("keydown", press, true); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useScreenOn(playing);

  const show = stage === "in" && (awake || list || !playing || done || !track), jump = (k: string) => { playDream(rodeo.list, k); setList(false); };
  return (
    <div className="dream" ref={root} role="dialog" aria-modal="true" aria-label="Inside Rodeo" tabIndex={-1} data-stage={stage} data-show={show || undefined} data-card={card || undefined} data-list={list || undefined}>
      <div className="dreamVeil" ref={veil} />
      {draws ? <canvas key={life} ref={canvas} className="dreamCanvas" aria-hidden="true" /> : <Stills world={track?.key ?? null} />}
      <img className="dreamCover" ref={cover} src={art ? coverAt(art, 640) : stillOf("pornography")} alt="" />
      <div className="dreamTop">
        <button className="dreamBtn" type="button" onClick={leave}><Icon name="chev-down" /><span>Leave</span></button>
        <span />
        <button className="dreamBtn" type="button" aria-expanded={list} onClick={() => setList(!list)}><Icon name="queue" /><span>Songs</span></button>
        {document.fullscreenEnabled && <button className="dreamBtn" type="button" aria-label="Full screen" onClick={() => void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => undefined))}><Icon name="expand" /></button>}
      </div>
      <div className="dreamBottom">
        <div className="dreamTitle" key={done ? "over" : current?.key} aria-live="polite">
          {done ? <><h2>That was Rodeo</h2><p>The cover is still open.</p></> : track ? <><h2>{track.title}</h2><p>{track.world.name}</p></> : <><h2>{current?.title ?? "Nothing is playing"}</h2><p>{current ? "This one isn't on the album, so you're drifting outside it." : "Pick a song and you'll fall in."}</p></>}
          {(done || !track) && rodeo.list.length > 0 && <button className="btn primary" type="button" onClick={() => playDream(rodeo.list)}>{done ? "Dream it again" : "Fall back in"}</button>}
        </div>
        <div className="dreamBar">
          <div className="dreamKeys">
            <button className="iconBtn" type="button" aria-label="Previous song" onClick={() => (audio.currentTime > 3 ? seek(0) : usePlayer.getState().prev())}><Icon name="prev" /></button>
            <button className="iconBtn dreamPlay" type="button" aria-label={playing ? "Pause" : "Play"} onClick={toggle}><Icon name={playing ? "pause" : "play"} /></button>
            <button className="iconBtn" type="button" aria-label="Next song" onClick={() => usePlayer.getState().next()}><Icon name="next" /></button>
          </div>
          <Album here={done ? null : key} have={rodeo.have} onPick={jump} />
        </div>
      </div>
      {list && (
        <nav className="dreamSongs" aria-label="Songs in the dream">
          <ol>{RODEO.map((t) => <li key={t.key}><button type="button" disabled={!rodeo.have.has(t.key)} aria-current={t.key === key || undefined} onClick={() => jump(t.key)} style={{ ["--c" as string]: t.world.palette[3] }}><b>{t.title}</b><span>{rodeo.have.has(t.key) ? t.world.name : "Not in your library"}</span></button></li>)}</ol>
        </nav>
      )}
    </div>
  );
}

/** The whole album as one line, a piece for each song, as long as the song is. The one you're in fills up. */
function Album({ here, have, onPick }: { here: string | null; have: Set<string>; onPick: (key: string) => void }) {
  const line = useRef<HTMLOListElement>(null);
  useEffect(() => { const set = () => { const s = usePlayer.getState(); line.current?.style.setProperty("--p", String(s.duration > 0 ? Math.min(1, s.time / s.duration) : 0)); }; set(); return usePlayer.subscribe(set); }, []);
  const at = RODEO.findIndex((t) => t.key === here);
  return (
    <ol className="dreamLine" ref={line} aria-label="The album">
      {RODEO.map((t, i) => (
        <li key={t.key} style={{ flexGrow: t.duration, ["--c" as string]: t.world.palette[3] }} data-at={i === at ? "now" : at >= 0 && i < at ? "past" : undefined}>
          <button type="button" disabled={!have.has(t.key)} aria-label={t.title} aria-current={i === at || undefined} onClick={() => onPick(t.key)}><span>{t.title}</span></button>
        </li>
      ))}
    </ol>
  );
}

/** For screens that can't draw it: the worlds as pictures, one melting into the next. */
function Stills({ world }: { world: string | null }) {
  const [two, setTwo] = useState<[string | null, string | null]>([null, world]);
  useEffect(() => { setTwo(([, b]) => b === world ? [null, b] : [b, world]); }, [world]);
  return <div className="dreamStills" aria-hidden="true">{two.map((k) => k && <img key={k} src={stillOf(k)} alt="" />)}</div>;
}

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, Math.max(0, ms)));
const fade = (el: Element | null, to: number, duration = 300) => { el?.animate([{ opacity: getComputedStyle(el).opacity }, { opacity: to }], { duration, fill: "forwards" }); };

/** Is somebody there? Goes quiet a few seconds after the last sign of them. */
function useAwake(): [boolean, () => void] {
  const [awake, set] = useState(true), timer = useRef(0), wake = useRef(() => { set(true); clearTimeout(timer.current); timer.current = window.setTimeout(() => set(false), REST); });
  useEffect(() => { wake.current(); return () => clearTimeout(timer.current); }, []);
  return [awake, wake.current];
}
/** A new song puts its name up for a moment. */
function useCard(song: string, on: boolean): boolean {
  const [up, set] = useState(false);
  useEffect(() => { if (!on) return; set(true); const t = setTimeout(() => set(false), CARD); return () => clearTimeout(t); }, [song, on]);
  return up;
}
/** A phone would switch its screen off in the middle of it. */
function useScreenOn(on: boolean): void {
  useEffect(() => {
    if (!on || !("wakeLock" in navigator)) return; let dead = false, lock: WakeLockSentinel | null = null;
    const ask = () => { if (!document.hidden) navigator.wakeLock.request("screen").then((l) => { if (dead) void l.release(); else lock = l; }).catch(() => undefined); }; ask(); document.addEventListener("visibilitychange", ask);
    return () => { dead = true; document.removeEventListener("visibilitychange", ask); void lock?.release().catch(() => undefined); };
  }, [on]);
}
