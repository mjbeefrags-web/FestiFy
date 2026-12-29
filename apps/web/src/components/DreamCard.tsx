/** On Home: the cover, ajar. */
import { Link } from "react-router";
import { PAGE, warmDream } from "../dream/open";
import { stillOf } from "../dream/stills";

export function DreamCard() {
  return (
    <section className="dreamCard glass" aria-label="Dreams">
      <span className="dreamDoor" aria-hidden="true"><span className="dreamBehind"><img src={stillOf("maria-im-drunk")} alt="" loading="lazy" /></span><span className="dreamLeaf"><img src={stillOf("pornography")} alt="" loading="lazy" /></span></span>
      <div><h2>Walk into an album</h2><p>Rodeo is the first one that opens. Every song is a world, and when it ends you fall into the next.</p></div>
      <Link className="btn ghost big" to={PAGE} onPointerEnter={warmDream}>Open the cover</Link>
    </section>
  );
}
