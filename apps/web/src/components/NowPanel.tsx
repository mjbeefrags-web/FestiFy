import { Link } from "react-router";
import { useArtist, useLyrics } from "../api/hooks";
import { openFestival, warmFestival } from "../festival/prefs";
import { setLiked } from "../lib/actions";
import { artistUrl, mmss, plural } from "../lib/format";
import { seek } from "../player/engine";
import { activeIndex, around, parseLrc } from "../player/lyrics";
import { upcoming, usePlayer, type Playable } from "../player/store";
import { alive } from "../player/vibe";
import { useMemo } from "react";
import { FestRing } from "./FestRing";
import { Icon } from "./Icon";
import { QItem } from "./SidePanel";
import { Art, ArtistLink } from "./tracks";

/** Beside whatever page you are on: the song, its words, who made it, and what is next. */
export function NowPanel() {
  const current = usePlayer((s) => s.current);
  if (!current) return <p className="panelEmpty">Play a song and its cover, words and artist show here.</p>;
  return (
    <div className="nowPanel">
      <div className="nowArt" ref={alive}><Art src={current.art} name={current.title} /></div>
      <div className="nowHead">
        <div>
          {current.albumId ? <Link className="nowTitle" to={`/album/${current.albumId}`}>{current.title}</Link> : <span className="nowTitle">{current.title}</span>}
          <ArtistLink className="nowArtist" name={current.artist} />
        </div>
        {current.id !== null && (
          <button type="button" className="iconBtn likeBtn" aria-pressed={current.liked}
            aria-label={current.liked ? "Remove from Liked songs" : "Save to Liked songs"}
            onClick={() => void setLiked({ id: current.id!, title: current.title }, !current.liked)}>
            <Icon name="heart" className="icon off" /><Icon name="heart-fill" className="icon on" />
          </button>
        )}
      </div>
      <button className="nowFest glass" type="button" onPointerEnter={warmFestival} onFocus={warmFestival} ref={alive}
        onClick={() => openFestival(() => usePlayer.getState().setStage(true))}>
        <span className="nowRing"><FestRing /><Icon name="tent" /></span>
        <span><strong>Step inside this song</strong><small>See it played live</small></span>
      </button>
      {current.id !== null && <Words id={current.id} />}
      {current.artist && <About name={current.artist} />}
      <Credits song={current} />
      <Next />
    </div>
  );
}

function Words({ id }: { id: number }) {
  const { data } = useLyrics(id);
  const time = usePlayer((s) => s.time);
  const lines = useMemo(() => (data?.synced ? parseLrc(data.synced) : []), [data]);
  const shown = around(lines, activeIndex(lines, time), 5);
  if (!shown.length) return null;
  return (
    <section className="nowCard glass nowWords" aria-label="Lyrics">
      <h3>Lyrics</h3>
      {shown.map((l) => <button key={l.time} type="button" data-now={l.now || undefined} onClick={() => seek(l.time)}>{l.text}</button>)}
      <button type="button" className="nowMore" onClick={() => usePlayer.getState().setPanel("lyrics")}>Show all the words</button>
    </section>
  );
}

function About({ name }: { name: string }) {
  const { data } = useArtist(name);
  const mine = data?.library.length ?? 0, top = data?.songs.slice(0, 3).map((s) => s.title) ?? [];
  return (
    <Link className="nowCard glass nowAbout" to={artistUrl(name)}>
      {data?.picture && <span className="nowFace"><Art src={data.picture} name={name} /></span>}
      <span className="nowAboutText">
        <h3>About the artist</h3>
        <strong>{data?.name ?? name}</strong>
        <span>{[data?.fans ? `${data.fans.toLocaleString()} fans on Deezer` : "", mine ? `${plural(mine, "song")} in your library` : ""].filter(Boolean).join(", ")}</span>
        {top.length > 0 && <span>Most played right now: {top.join(", ")}</span>}
      </span>
    </Link>
  );
}

function Credits({ song }: { song: Playable }) {
  const rows: [string, string][] = [["Performed by", song.artist], ["From", song.album], ["Length", song.duration ? mmss(song.duration) : ""], ["Mix", song.is8d ? "8D, best in headphones" : ""]];
  return (
    <section className="nowCard glass">
      <h3>Credits</h3>
      <dl>{rows.filter(([, v]) => v).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    </section>
  );
}

function Next() {
  const state = usePlayer(), queued = state.upNext.slice(0, 3), then = upcoming(state).slice(0, 3 - queued.length);
  if (!queued.length && !then.length) return null;
  return (
    <section className="nowCard glass">
      <h3>Next in queue <button type="button" onClick={() => state.setPanel("queue")}>Open queue</button></h3>
      {queued.map((t, i) => <QItem key={t.key} track={t} onRemove={() => state.removeUpNext(i)} />)}
      {then.map(({ track, position }) => <QItem key={`${track.key}-${position}`} track={track} onPlay={() => state.jumpTo(position)} />)}
    </section>
  );
}
