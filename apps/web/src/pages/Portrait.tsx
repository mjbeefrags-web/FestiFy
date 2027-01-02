import { Link } from "react-router";
import { usePortrait } from "../api/hooks";
import { Icon } from "../components/Icon";
import { Empty, Loading, Notice } from "../components/ui";
import { artistUrl } from "../lib/format";
import { Swell } from "../room/Swell";

export function PortraitPage() {
  const { data, isLoading, error } = usePortrait();
  if (isLoading) return <Loading />;
  if (error || !data) return <Notice title="Couldn't read your portrait">{error?.message}</Notice>;

  if (!data.enough_data) {
    return (
      <div className="page portrait">
        <Empty title={data.name}>{data.portrait}</Empty>
      </div>
    );
  }

  return (
    <div className="page portrait" style={{ ["--soul" as string]: data.color }}>
      <header className="portraitHero">
        <div className="portraitOrb" aria-hidden="true" style={{ ["--energy" as string]: String(data.energy) }} />
        <Swell text={data.name} most={[210, 120]} />
        <p className="portraitTagline">{data.tagline}</p>
      </header>

      <p className="portraitProse">{data.portrait}</p>

      {data.traits.length > 0 && (
        <div className="portraitTraits">
          {data.traits.map((t) => <section key={t.title}><h2>{t.title}</h2><p>{t.detail}</p></section>)}
        </div>
      )}

      {data.keywords.length > 0 && (
        <section><h2 className="shelfTitle">The words your songs keep saying</h2><p className="portraitWords">{data.keywords.join(", ")}</p></section>
      )}

      {data.top_artists.length > 0 && (
        <section>
          <h2 className="shelfTitle">The voices at your centre</h2>
          <div className="chips">{data.top_artists.map((a) => <Link key={a} className="chip" to={artistUrl(a)}>{a}</Link>)}</div>
        </section>
      )}

      <p className="portraitNote">
        <Icon name="bulb" />
        Drawn from your own library. {data.generated_by === "ai" ? "Written with help from an AI." : "Figured out right here on your Festi."}
      </p>
    </div>
  );
}
