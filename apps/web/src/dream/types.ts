import type { Push } from "./drive";
/**
 * The words the dream is written in. An album is a list of DreamTracks: data only, no three.js, so that a page can
 * talk about the journey without loading it. What draws a world is in worlds/, found by the track's key.
 */

/** One moment on a song's written timeline: from `t` seconds, over `over` seconds, these things become this much. */
export interface DreamCue {
  t: number; name: string; over?: number;
  /** Written for a drop, or a change of section: goes to the one nearby in the recording being played, if there is one. */
  on?: "drop" | "section";
  set: Record<string, number>;
}

export interface DreamWorld {
  name: string;
  /** The one impossible thing that is true here and nowhere else. */
  law: string;
  /** For the page and the controls, darkest first. The scene mixes its own from the same five. */
  palette: readonly [string, string, string, string, string];
  /** The Blender pieces it is made of: a file in assets/, from art/dream. */
  assets: string;
}

export interface DreamTrack {
  /** Never changes, whatever the file is called. */
  key: string; title: string;
  /** Other names it goes by. */
  also?: string[];
  /** Seconds, on the album. */
  duration: number;
  world: DreamWorld;
  timeline: DreamCue[];
  entrance: { shape: Shape; /** Pieces of its own that come through the hole before you do. */ heralds: string[] };
  /** How this world comes apart when the song is nearly over. */
  exit: Undoing;
}

/** The hole into a world, cut in its own shape. The order is the shader's. */
export const SHAPES = ["layers", "door", "fur", "tide", "bottle", "eyelid", "swarm", "copier", "pane", "squares", "ripple", "rays", "cracks", "lattice", "cloth", "line", "sleeve"] as const;
export type Shape = (typeof SHAPES)[number];
export const UNDOINGS = ["swing", "pool", "soak", "drain", "blink", "gutter", "sweep", "shatter", "shut", "sink", "pop", "crack", "mend", "whip", "cut", "sleeve"] as const;
export type Undoing = (typeof UNDOINGS)[number];

/** What is known about one moment of a song. Worked out from the song alone, so it is the same however you got there. */
export interface Hear {
  t: number; /** Has the song been analysed? */ known: boolean;
  /** 0 to 1, smoothed a bar or so: how much is going on. */ energy: number;
  bass: number; high: number; voice: number;
  /** 1 on the beat, gone before the next one. Stronger when there is weight behind it. */ kick: number;
  beat: number; beatPhase: number; bar: number; barPhase: number;
  /** How far you have come. It only ever grows, and it grows faster where the song is louder. */ go: number;
  /** What the voice is doing: a word landing, one being held, a run of quick ones. */ word: Push;
}
