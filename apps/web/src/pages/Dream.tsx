/** The page the dreams are entered from. One so far: Rodeo. */
import { useRef } from "react";
import { Link } from "react-router";
import { Icon } from "../components/Icon";
import { Loading } from "../components/ui";
import { dreamKey, trackOf } from "../dream/match";
import { useEnterDream, warmDream } from "../dream/open";
import { FULL, outline } from "../dream/outline";
import { RODEO } from "../dream/rodeo";
import { useRodeo } from "../dream/songs";
import { stillOf } from "../dream/stills";
import { useFestival } from "../festival/prefs";
import { coverAt } from "../lib/cover";
import { plural } from "../lib/format";
import { usePlayer } from "../player/store";

export function DreamPage() {
  const { list, have, art, loading, clips } = useRodeo(), enter = useEnterDream(), cover = useRef<HTMLButtonElement>(null), now = trackOf(usePlayer((s) => dreamKey(s.current))), vice = useFestival((s) => s.vice), prefs = useFestival((s) => s.set);
  if (loading) return <Loading label="Opening the cover" />;
  const go = (key?: string) => enter(cover.current, art, list, key), missing = RODEO.length - have.size;
  return (
    <div className="page dreamPage">
      <header className="dreamHero">
        <button className="dreamDoor" type="button" ref={cover} data-dream-cover disabled={!list.length} aria-label="Enter Rodeo through its cover" onPointerEnter={warmDream} onFocus={warmDream} onClick={() => go()}>
          <span className="dreamBehind"><img src={stillOf(now?.key ?? "maria-im-drunk")} alt="" /></span>
          <span className="dreamLeaf">{art ? <img src={coverAt(art, 640)} alt="" /> : <img src={stillOf("pornography")} alt="" />}</span>
        </button>
        <div className="dreamSay">
          <h1 className="display">Rodeo opens</h1>
          <p className="lede">Travis Scott's album as one long dream. Sixteen songs, sixteen worlds, each with one impossible rule. When a song ends you don't skip to the next one. You fall into it.</p>
          {list.length ? (
            <div className="festActions">
              <button className="btn primary big" type="button" onPointerEnter={warmDream} onFocus={warmDream} onClick={() => go()}>{now ? `Fall into ${now.title}` : "Enter the art"}</button>
            </div>
          ) : (
            <><p className="dreamNote">You need the album to go in. Find it, and the cover opens.</p><Link className="btn primary big" to="/search?q=Travis%20Scott%20Rodeo"><Icon name="search" />Find Rodeo</Link></>
          )}
          {list.length > 0 && <p className="dreamNote">{clips ? "Songs play as 30-second clips on this station, so the worlds go by quickly." : missing ? `${plural(missing, "song")} from the album ${missing === 1 ? "isn't" : "aren't"} in your library yet. The dream goes round ${missing === 1 ? "it" : "them"}.` : "About 75 minutes from end to end. Headphones, and a dark room."}</p>}
          {list.length > 0 && (
            <label className="dreamAge">
              <span className="switch"><input type="checkbox" role="switch" checked={vice} aria-describedby="age" onChange={(e) => { const on = e.target.checked; if (!on || window.confirm("This adds needles, powder and the words as they were sung. It also turns on the 18+ scenes in the festival. Only turn it on if everybody watching is 18 or over. Turn it on?")) prefs({ vice: on }); }} /><span aria-hidden="true" /></span>
              <span><b>18+ version</b><span id="age">It's dark in there either way: pills, smoke, blades, bones and blood. This adds needles, powder and uncensored words.</span></span>
            </label>
          )}
        </div>
      </header>
      <section aria-labelledby="holes">
        <h2 className="shelfTitle" id="holes">Or drop straight into one</h2>
        <ol className="dreamHoles">
          {RODEO.map((t) => (
            <li key={t.key}>
              <button type="button" disabled={!have.has(t.key)} onPointerEnter={warmDream} onClick={() => go(t.key)} aria-describedby={`law-${t.key}`}
                style={{ ["--hole" as string]: outline(t.entrance.shape), ["--open" as string]: FULL, ["--c" as string]: t.world.palette[3] }}>
                <span className="dreamHole"><img src={stillOf(t.key)} alt="" loading="lazy" decoding="async" /></span>
                <b>{t.title}</b>
                <span className="dreamLaw" id={`law-${t.key}`}>{have.has(t.key) ? t.world.law : "Not in your library"}</span>
              </button>
            </li>
          ))}
        </ol>
      </section>
      <p className="fineprint">This is the first album we've made a dream for. The light keeps to three flashes a second unless you turn that off in the festival's settings, and a device set to reduced motion gets a calmer trip.</p>
    </div>
  );
}
