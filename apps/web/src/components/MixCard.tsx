import type { Mix, StationSeed } from "../api/client";
import { api } from "../api/client";
import { fromTrack, usePlayer } from "../player/store";
import { Icon } from "./Icon";
import { Art } from "./tracks";
import { toast } from "./ui";

/** A mix, wearing one cover and a wristband with its name on. */
export function MixCard({ mix, tone = 0 }: { mix: Mix; tone?: number }) {
  const play = () => usePlayer.getState().playList(mix.tracks.map(fromTrack), 0, { label: mix.title, shuffle: true });
  return (
    <div className="card mixCard" style={{ ["--tone" as string]: `var(${["--lamp", "--flare", "--pool", "--grass"][tone % 4]})` }}>
      <button className="cardArt" type="button" onClick={play} aria-label={`Play ${mix.title}: ${mix.subtitle}`}>
        {mix.art[0] ? <Art src={mix.art[0]} name={mix.title} /> : <Icon name="sparkles" />}
        <span className="mixBand">{mix.title}</span>
        <span className="cardPlay"><Icon name="play" /></span>
      </button>
      <span className="mixWho">{mix.subtitle}</span>
    </div>
  );
}

/** Radio from an artist: three covers on a dial. */
export function StationCard({ station, faces }: { station: StationSeed; faces: string[] }) {
  const play = async () => {
    try {
      const [first] = await api.tracks([station.seed]), { tracks } = await api.recommendNext(station.seed, 40);
      usePlayer.getState().playList([first, ...tracks].map(fromTrack), 0, { label: `${station.artist} radio`, shuffle: false });
      if (!usePlayer.getState().autoplay) usePlayer.getState().setAutoplay(true); // a station doesn't end
    } catch (e) { toast((e as Error).message, "error"); }
  };
  return (
    <div className="card stationCard">
      <button className="stationDial" type="button" onClick={() => void play()} aria-label={`Play ${station.artist} radio`}>
        {[faces[1], station.art[0] ?? "", faces[0]].map((src, i) => <span key={i}><Art src={src} name={i === 1 ? station.artist : station.also[i === 0 ? 1 : 0] ?? "♪"} /></span>)}
        <span className="cardPlay"><Icon name="play" /></span>
      </button>
      <span className="cardTitle">{station.artist} radio</span>
      {station.also.length > 0 && <span className="mixWho">With {station.also.join(", ")}</span>}
    </div>
  );
}
