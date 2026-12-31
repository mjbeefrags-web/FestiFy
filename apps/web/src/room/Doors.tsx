/** Festi's own places in a row, wide, like stills from a film you can walk into. */
import { useMemo } from "react";
import { useLibrary } from "../api/hooks";
import { Carousel } from "../components/Carousel";
import { dreamKey, dreamOf } from "../dream/match";
import { useDoor, warmDoor } from "./enter";
import { PLACES, placeOf } from "./places";

export function Doors() {
  const { data } = useLibrary(), through = useDoor();
  const mine = useMemo(() => new Set(dreamOf(data?.songs ?? []).map(dreamKey)), [data]);
  const dreams = PLACES.filter((p) => p.kind === "dream"), shown = [placeOf("slam"), ...(mine.size ? dreams.filter((p) => mine.has(p.key)) : dreams.slice(0, 5))];
  return (
    <section className="shelf">
      <h2 className="shelfTitle">Walk into it</h2>
      <Carousel className="doors" label="Walk into it">
        {shown.map((p) => (
          <button key={p.key} type="button" className="way" onPointerEnter={() => warmDoor(p)} onFocus={() => warmDoor(p)} onClick={(e) => through(p, e.currentTarget)}>
            <img src={p.src} alt="" loading="lazy" decoding="async" />
            <span><b>{p.kind === "pit" ? "The festival" : p.title}</b>{p.line}</span>
          </button>
        ))}
      </Carousel>
    </section>
  );
}
