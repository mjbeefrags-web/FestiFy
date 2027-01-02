import { useState } from "react";
import { Link } from "react-router";
import { fromTrack, usePlayer } from "../player/store";
import { useRecap } from "../api/hooks";
import { Art, TrackList } from "../components/tracks";
import { Icon } from "../components/Icon";
import { Empty, Loading, Notice } from "../components/ui";
import { artistUrl, plural } from "../lib/format";
import { Swell } from "../room/Swell";
import { coverAt } from "../lib/cover";

export function RecapPage() {
  const [year, setYear] = useState<number | undefined>(undefined);
  const { data, isLoading, error } = useRecap(year);
  const play = usePlayer((s) => s.playList);

  if (isLoading) return <Loading />;
  if (error || !data) return <Notice title="Couldn't load your recap">{error?.message}</Notice>;

  const years = data.available_years.length ? data.available_years : [data.year];
  const songs = data.top_tracks.map((t) => t.track);

  const most = data.most_replayed;
  return (
    <div className="page recap">
      <header className="recapHero">
        {most?.track.art && <img className="recapBack" src={coverAt(most.track.art, 640)} alt="" />}
        <Swell text={String(data.year)} most={[330, 190]} />
        <p className="recapHeadline">{data.headline}</p>
        {years.length > 1 && (
          <div className="chips" role="group" aria-label="Choose a year">
            {years.map((y) => <button key={y} type="button" className="chip" aria-pressed={y === data.year} onClick={() => setYear(y)}>{y}</button>)}
          </div>
        )}
      </header>

      {!data.total_plays ? (
        <Empty title="Nothing recorded yet">Play some music and your {data.year} fills in as you go.</Empty>
      ) : (
        <>
          <dl className="recapStats">
            <Stat value={data.total_minutes} one="minute played" many="minutes played" />
            <Stat value={data.total_plays} one="song played" many="songs played" />
            <Stat value={data.unique_songs} one="different song" many="different songs" />
            <Stat value={data.unique_artists} one="artist" many="artists" />
          </dl>

          {most && (
            <section className="recapFeature">
              <Art src={most.track.art} name={most.track.title} className="recapFeatureArt" />
              <div>
                <p>The song you couldn't stop playing</p>
                <h2>{most.track.title}</h2>
                <p>{most.track.artist}, played {plural(most.plays, "time")}</p>
                <button type="button" className="btn primary" onClick={() => play(songs.map(fromTrack), Math.max(0, songs.findIndex((s) => s.id === most.track.id)), { label: `Your ${data.year}`, url: "/recap" })}>
                  <Icon name="play" />Play it again
                </button>
              </div>
            </section>
          )}

          {data.top_artists.length > 0 && (
            <section>
              <h2 className="shelfTitle">Who you played most</h2>
              <ol className="cards faces recapArtists">
                {data.top_artists.slice(0, 8).map((a) => (
                  <li key={a.name}>
                    <Link className="card" to={artistUrl(a.name)}>
                      <span className="cardArt faceArt"><Art src={a.art} name={a.name} /></span>
                      <span className="cardTitle">{a.name}</span><span className="cardSub">{plural(a.plays, "play")}</span>
                    </Link>
                  </li>
                ))}
              </ol>
            </section>
          )}

          <section>
            <h2 className="shelfTitle">Your songs of {data.year}</h2>
            <TrackList tracks={songs} label={`Your ${data.year}`} url="/recap" />
          </section>

          <footer className="recapFooter">
            {data.busiest_day && <p>Your busiest day was <strong>{data.busiest_day}</strong>{data.busiest_day_plays ? `, with ${plural(data.busiest_day_plays, "song")}` : ""}.</p>}
            <p>All in all, {data.year} was <strong>{data.vibe}</strong>.</p>
          </footer>
        </>
      )}
    </div>
  );
}

function Stat({ value, one, many }: { value: number; one: string; many: string }) {
  return <div><dd>{value.toLocaleString()}</dd><dt>{value === 1 ? one : many}</dt></div>;
}
