import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { useLibrary } from "../api/hooks";
import { Icon } from "../components/Icon";
import { AlbumCard, Art, PlaylistCard, TrackList } from "../components/tracks";
import { Empty, Loading, Notice } from "../components/ui";
import { AddSongs, useVisitor } from "../components/Visitor";
import { newPlaylist } from "../lib/actions";
import { artistUrl, plural } from "../lib/format";
import { lineup } from "../lib/lineup";
import { Swell } from "../room/Swell";

const VIEWS = { albums: "Albums", artists: "Artists", songs: "Songs", playlists: "Playlists", liked: "Liked" } as const;
type View = keyof typeof VIEWS;
type Sort = "recent" | "name" | "artist";

export function LibraryPage() {
  const { data, isLoading, error } = useLibrary();
  const [params, setParams] = useSearchParams(), visitor = useVisitor();
  const asked = params.get("view") ?? "", view: View = asked in VIEWS ? (asked as View) : "albums";
  const [filter, setFilter] = useState("");
  const [sort, setSort] = useState<Sort>("recent");

  const f = filter.trim().toLowerCase();
  const match = (...fields: string[]) => !f || fields.some((x) => x.toLowerCase().includes(f));

  const albums = useMemo(() => {
    const list = (data?.albums ?? []).filter((a) => match(a.title, a.artist));
    if (sort === "name") return [...list].sort((a, b) => a.title.localeCompare(b.title));
    if (sort === "artist") return [...list].sort((a, b) => a.artist.localeCompare(b.artist) || a.title.localeCompare(b.title));
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, f, sort]);
  const playlists = useMemo(() => {
    const list = (data?.playlists ?? []).filter((p) => match(p.name, p.description));
    return sort === "name" ? [...list].sort((a, b) => a.name.localeCompare(b.name)) : list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, f, sort]);
  const songs = useMemo(() => {
    const list = (data?.songs ?? []).filter((s) => match(s.title, s.artist, s.album));
    if (sort === "name") return [...list].sort((a, b) => a.title.localeCompare(b.title));
    if (sort === "artist") return [...list].sort((a, b) => a.artist.localeCompare(b.artist));
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, f, sort]);

  const artists = useMemo(() => {
    const acts = lineup(data?.songs ?? []).filter((a) => match(a.name));
    return sort === "name" || sort === "artist" ? acts.sort((a, b) => a.name.localeCompare(b.name)) : acts; // the most songs first
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, f, sort]);

  if (isLoading) return <Loading />;
  if (error || !data) return <Notice title="Couldn't load your library">{error?.message}</Notice>;

  const setView = (v: View) => setParams(v === "albums" ? {} : { view: v }, { replace: true });
  const liked = songs.filter((s) => s.liked);
  const count: Record<View, number> = { albums: albums.length, artists: artists.length, songs: songs.length, playlists: playlists.length, liked: liked.length };
  const none = (what: string) => <Empty title={f ? `No ${what} match` : `No ${what} yet`}>{visitor ? "Add some from this device." : "Search for something and download it."}</Empty>;

  return (
    <div className="page">
      <header className="pageHead">
        <Swell text="Your music" most={[112, 60]} />
        {visitor && <div className="festActions"><AddSongs className="btn primary" /></div>}
      </header>
      <div className="libraryBar">
        <div className="chips" role="tablist" aria-label="Show">
          {(Object.keys(VIEWS) as View[]).map((v) => (
            <button key={v} type="button" role="tab" className="chip" aria-selected={view === v} onClick={() => setView(v)}>
              {VIEWS[v]}<i>{count[v]}</i>
            </button>
          ))}
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <label className="filter">
            <Icon name="search" />
            <span className="visuallyHidden">Filter your library</span>
            <input type="search" value={filter} placeholder="Filter" onChange={(e) => setFilter(e.target.value)} />
          </label>
          <label className="select">
            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort by">
              <option value="recent">Recently added</option>
              <option value="name">Name</option>
              <option value="artist">Artist</option>
            </select>
            <Icon name="chev-down" />
          </label>
        </div>
      </div>

      {view === "songs" && (songs.length ? <TrackList tracks={songs} label="Your music" url="/library?view=songs" head /> : none("songs"))}
      {view === "liked" && (liked.length ? <TrackList tracks={liked} label="Liked songs" url="/liked" head />
        : <Empty title={f ? "No liked songs match" : "Songs you like show up here"}>Tap the heart on any song, or press L while it plays.</Empty>)}
      {view === "albums" && (albums.length ? <div className="cards">{albums.map((a) => <AlbumCard key={a.id} album={a} />)}</div> : none("albums"))}
      {view === "artists" && (artists.length ? (
        <div className="cards faces">
          {artists.map((a) => (
            <Link key={a.name} className="card" to={artistUrl(a.name)}>
              <span className="cardArt faceArt"><Art src={a.songs.find((s) => s.art)?.art} name={a.name} /></span>
              <span className="cardTitle">{a.name}</span><span className="cardSub">{plural(a.songs.length, "song")}</span>
            </Link>
          ))}
        </div>
      ) : none("artists"))}
      {view === "playlists" && (
        <div className="cards">
          {playlists.map((p) => <PlaylistCard key={p.id} playlist={p} />)}
          {!f && <button className="card newCard" type="button" onClick={() => void newPlaylist()}>
            <span className="cardArt"><Icon name="plus" /></span><span className="cardTitle">New playlist</span>
          </button>}
        </div>
      )}
    </div>
  );
}
