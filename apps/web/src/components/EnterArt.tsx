/** On an album that has a dream: the button that opens its cover. */
import { dreamOf } from "../dream/match";
import { useEnterDream, warmDream } from "../dream/open";
import type { Playable } from "../player/store";
import { Icon } from "./Icon";

/** Songs enough for it to be the album, and not one song that was on it. */
export const hasDream = (songs: { title: string; artist: string; album?: string | null }[]): boolean => dreamOf(songs).length >= 6;

export function EnterArt({ list, art }: { list: () => Playable[]; art: string }) {
  const enter = useEnterDream();
  return (
    <button className="btn primary big" type="button" onPointerEnter={warmDream} onFocus={warmDream} title="Go through the cover. Every song is a world"
      onClick={() => enter(document.querySelector("[data-dream-cover]"), art, dreamOf(list()))}><Icon name="moon" />Enter the art</button>
  );
}
