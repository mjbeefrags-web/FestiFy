import { useMemo } from "react";
import { Link } from "react-router";
import { api } from "../api/client";
import { useHome, useRecommend } from "../api/hooks";
import { Carousel } from "../components/Carousel";
import { Icon } from "../components/Icon";
import { MixCard, StationCard } from "../components/MixCard";
import { QuickPicks } from "../components/QuickPicks";
import { DreamCard } from "../components/DreamCard";
import { Tonight } from "../components/Tonight";
import { AlbumCard, LikedCard, PlaylistCard, Tiles, TrackList } from "../components/tracks";
import { Empty, Loading, Notice } from "../components/ui";
import { AddSongs, useVisitor } from "../components/Visitor";
import { playTracks } from "../lib/actions";
import { greeting } from "../lib/format";

export function HomePage() {
  const { data, isLoading, error } = useHome();
  const { data: rec } = useRecommend(), visitor = useVisitor();
  const faces = useMemo(() => new Map((rec?.stations ?? []).map((s) => [s.artist, s.art[0]])), [rec]);
  if (isLoading) return <Loading />;
  if (error || !data) return <Notice title="Couldn't load your music">{error?.message}</Notice>;

  const starter = data.starter;
  const nothing = data.track_count === 0;
  const because = rec?.because[0];
  const best = (rec?.mixes ?? []).map((m) => ({ ...m, title: `${m.title} mix`, subtitle: `The best of ${m.title} in your library` }));
  const few = (rec?.daily.length ?? 0) < 4, forYou = [...(rec?.daily ?? []), ...(few ? best : [])]; // a small library gets one good shelf, not two thin ones

  return (
    <div className="page homePage">
      <header className="homeHead">
        <h1 className="display">{greeting()}</h1>
        {nothing && visitor && <>
          <p className="lede">Add songs from this device and stand in the crowd while they play. They stay in this browser and are never uploaded.</p>
          <div className="festActions"><AddSongs /><Link className="btn ghost big" to="/search"><Icon name="search" />Search for a clip</Link></div>
        </>}
        {nothing && !visitor && <p className="lede">Your station is empty. Search any song on Spotify or Apple Music and download it for free.</p>}
        {nothing && !visitor && <Link className="btn primary big" to="/search"><Icon name="search" />Find something to play</Link>}
      </header>

      {starter && starter.total > 0 && starter.done + starter.failed < starter.total && (
        <section className="starter" aria-live="polite">
          <span className="starterIcon"><span className="spinner" /></span>
          <div className="starterText">
            <h2>Setting up your first albums</h2>
            <p>{starter.albums.join(", ")} are downloading so there's something to play straight away. You can listen while it works.</p>
            <div className="jobBar"><span style={{ ["--p" as string]: (starter.done + starter.failed) / starter.total }} /></div>
            <p className="starterCount">{starter.done} of {starter.total} songs ready{starter.failed ? `, ${starter.failed} couldn't be found` : ""}</p>
          </div>
        </section>
      )}

      {!nothing && <QuickPicks data={data} />}
      {!nothing && <Tonight />}
      <DreamCard />

      {forYou.length > 0 && (
        <section className="shelf">
          <div className="shelfHead"><h2 className="shelfTitle">Made for you</h2><Link className="shelfLink" to="/discover">Show all</Link></div>
          <Carousel className="cards" label="Made for you">{forYou.map((m, i) => <MixCard key={m.id} mix={m} tone={i} />)}</Carousel>
        </section>
      )}

      {data.recent.length > 0 && (
        <section className="shelf">
          <h2 className="shelfTitle">Jump back in</h2>
          <Tiles tracks={data.recent.slice(0, 8)} />
        </section>
      )}

      {rec && rec.stations.length > 1 && (
        <section className="shelf">
          <h2 className="shelfTitle">Radio stations</h2>
          <Carousel className="cards" label="Radio stations">
            {rec.stations.map((s) => <StationCard key={s.artist} station={s} faces={s.also.map((a) => faces.get(a) ?? "")} />)}
          </Carousel>
        </section>
      )}

      {!few && best.length > 0 && (
        <section className="shelf">
          <h2 className="shelfTitle">Your top mixes</h2>
          <Carousel className="cards" label="Your top mixes">
            {best.map((m, i) => <MixCard key={m.id} mix={m} tone={i + 2} />)}
          </Carousel>
        </section>
      )}

      {(data.playlists.length > 0 || data.liked_count > 0) && (
        <section className="shelf">
          <div className="shelfHead"><h2 className="shelfTitle">Your playlists</h2>
            <Link className="shelfLink" to="/library">Show all</Link></div>
          <Carousel className="cards" label="Your playlists">
            {data.liked_count > 0 && <LikedCard count={data.liked_count} />}
            {data.playlists.slice(0, 14).map((p) => <PlaylistCard key={p.id} playlist={p} />)}
          </Carousel>
        </section>
      )}

      {data.albums.length > 0 && (
        <section className="shelf">
          <div className="shelfHead"><h2 className="shelfTitle">Albums</h2>
            <Link className="shelfLink" to="/library?view=albums">Show all</Link></div>
          <Carousel className="cards" label="Albums">
            {data.albums.slice(0, 20).map((a) => (
              <AlbumCard key={a.id} album={a} onPlay={async () => {
                const album = await api.album(a.id);
                playTracks(album.tracks, 0, { label: album.title, url: `/album/${album.id}`, shuffle: false });
              }} />
            ))}
          </Carousel>
        </section>
      )}

      {because && (
        <section className="shelf">
          <div className="shelfHead"><h2 className="shelfTitle">Because you listened to {because.track.title}</h2><Link className="shelfLink" to="/discover">Show all</Link></div>
          <Tiles tracks={because.songs.slice(0, 8)} label={`Because you listened to ${because.track.title}`} />
        </section>
      )}

      {data.on_repeat.length > 0 && (
        <section className="shelf">
          <h2 className="shelfTitle">On repeat</h2>
          <TrackList tracks={data.on_repeat} label="On repeat" url="/" />
        </section>
      )}

      {data.fresh.length > 0 && (
        <section className="shelf">
          <h2 className="shelfTitle">Freshly added</h2>
          <TrackList tracks={data.fresh} label="Freshly added" url="/" />
        </section>
      )}

      {nothing && !starter && !visitor && (
        <section className="shelf">
          <Empty title="Nothing here yet" action={<Link className="btn ghost" to="/settings">Add a music folder</Link>}>
            Already have music files? Drop them anywhere on this page, or point Festi at a folder.
          </Empty>
        </section>
      )}
    </div>
  );
}
