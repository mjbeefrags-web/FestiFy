import { useParams } from "react-router";
import { useCatalogAlbum } from "../api/hooks";
import { CatalogRows, DownloadOptions, playSongs, startDownload, useFullSongs, useJobsByKey } from "../components/downloads";
import { Hero } from "../components/collection";
import { EnterArt, hasDream } from "../components/EnterArt";
import { Icon } from "../components/Icon";
import { Art, ArtistLink } from "../components/tracks";
import { Loading, Notice } from "../components/ui";
import { plural, runtime, sourceLabel } from "../lib/format";
import { playableOf, pointAt, pointAway } from "../lib/stream";

export function CatalogAlbumPage() {
  const key = decodeURIComponent(useParams().key ?? "");
  const { data: album, isLoading, error } = useCatalogAlbum(key);
  const jobs = useJobsByKey();
  const full = useFullSongs();
  if (isLoading) return <Loading label="Opening album" />;
  if (error || !album) return <Notice title="Couldn't open this album">{error?.message}</Notice>;

  const missing = album.tracks.filter((t) => !t.owned && !jobs.get(t.key)?.active && jobs.get(t.key)?.status !== "done");
  const busy = album.tracks.filter((t) => jobs.get(t.key)?.active).length;
  const dream = hasDream(album.tracks);
  const first = full ? album.tracks[0] : album.tracks.find((t) => t.preview);

  return (
    <div className="page collection">
      <Hero art={<div className="heroArt" data-dream-cover={dream || undefined}><Art src={album.artwork} name={album.title} /></div>} title={album.title}
        by={<><ArtistLink name={album.artist} />
          {album.year && <span className="heroYear">{album.year}</span>}</>}
        stats={`${plural(album.tracks.length, "song")}, ${runtime(album.duration)}, from ${sourceLabel(album.source)}`} />
      <div className="actions">
        {first && (
          <button className="btn primary big" type="button" onClick={() => playSongs(album.tracks, first, full, album.title)}
            onPointerEnter={full ? () => pointAt(first) : undefined} onPointerLeave={full ? pointAway : undefined}>
            <Icon name="play" />{full ? "Play album" : "Play previews"}
          </button>
        )}
        {dream && <EnterArt art={album.artwork} list={() => album.tracks.flatMap((t) => playableOf(t, full) ?? [])} />}
        {full && <><button className={`btn big ${first ? "ghost" : "primary"}`} type="button" disabled={!missing.length}
          onClick={() => void startDownload(missing, { playlistName: album.title })}>
          <Icon name={missing.length ? "download" : "check"} />
          {busy ? `Downloading ${plural(busy, "song")}` : missing.length === album.tracks.length ? "Download album"
            : missing.length ? `Download ${plural(missing.length, "missing song")}` : "In your library"}
        </button>
        <DownloadOptions /></>}
      </div>
      <CatalogRows songs={album.tracks} showAlbum={false} numbered label={album.title} />
      <p className="fineprint">{full ? "Songs play in full without downloading. Download the ones you want to keep. Both come from free sources such as YouTube."
        : `Previews are 30-second clips from ${sourceLabel(album.source)}.`}</p>
    </div>
  );
}
