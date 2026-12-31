import { useMemo } from "react";
import { Link } from "react-router";
import { useLibrary } from "../api/hooks";
import { openFestival, warmFestival } from "../festival/prefs";
import { playTracks } from "../lib/actions";
import { coverAt } from "../lib/cover";
import { plural } from "../lib/format";
import { lineup } from "../lib/lineup";
import { usePlayer } from "../player/store";
import { alive } from "../player/vibe";
import { FestRing } from "./FestRing";
import { Icon } from "./Icon";
import { Art } from "./tracks";

const walkIn = () => openFestival(() => usePlayer.getState().setStage(true));

/** The top of Home: tonight's show. Whatever is on, or your biggest act, one press from being inside it. */
export function Tonight() {
  const { data } = useLibrary(), current = usePlayer((s) => s.current);
  const acts = useMemo(() => lineup(data?.songs ?? []).slice(0, 6), [data]), top = acts[0];
  if (!top) return null;
  const go = () => { if (!current) playTracks(top.songs, 0, { label: `${top.name}'s set`, url: "/festival", shuffle: true }); walkIn(); };
  const art = current?.art || top.songs.find((s) => s.art)?.art;
  return (
    <section className="tonight glass" aria-label="Festival" ref={alive}>
      <div className="tonightSky" aria-hidden="true">{art && <img src={coverAt(art, 96)} alt="" />}</div>
      <div className="tonightText">
        <h2>{current ? current.title : top.name}</h2>
        <p>{current ? current.artist ? `${current.artist} is on stage. Get in the pit.` : "It's on right now. Get in the pit." : `${plural(top.songs.length, "song")}, one night, and you're in the front row.`}</p>
        <div className="tonightGo">
          <button className="btn primary big" type="button" onPointerEnter={warmFestival} onFocus={warmFestival} onClick={go}><Icon name="tent" />Walk in</button>
          <Link className="btn ghost big" to="/festival">See the line-up</Link>
        </div>
      </div>
      <div className="tonightRing" aria-hidden="true"><FestRing /><span><Art src={art} name={current?.title ?? top.name} /></span></div>
      {acts.length > 2 && <div className="tonightBand" aria-hidden="true">{acts.map((a) => <span key={a.name}>{a.name}</span>)}</div>}
    </section>
  );
}
