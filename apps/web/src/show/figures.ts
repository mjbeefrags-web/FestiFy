/**
 * Who walks on. Some artists have a figure of their own (made in Blender: art/festival/stars.py): when a song of
 * theirs plays, it takes the performer's place and brings its own colours, moves and weather. Two of them on one
 * song: both walk on, and the two vibes are mixed. They are toys in a style, not portraits. Pure.
 */
export const FIGURE_IDS = ["rodeo", "seventeen", "ovation", "bloom", "acid", "nile", "cairo", "compton", "eightmile", "dusk", "metro", "cactus", "posty"] as const;
export type FigureId = (typeof FIGURE_IDS)[number];
/** What is in the air. */
export type Weather = "embers" | "smoke" | "rain" | "ash" | "gold" | "petals" | "fireflies" | "acid" | "sand" | "snow" | "sparks";
export interface Vibe {
  /** Stage light: main, accent, highlight. */ palette: [string, string, string];
  weather: Weather[];
  /** What they do in the big parts, and the rest of the time. */ loud: string[]; easy: string[];
  /** What the crowd keeps coming back to. */ crowd: string[];
  /** 0 a love song, 1 a riot. */ heat: number;
}
export interface Figure { names: string[]; vibe: Vibe }

export const FIGURES: Record<FigureId, Figure> = {
  rodeo: { names: ["travis scott", "travi$ scott", "la flame"], vibe: { palette: ["#ff3a14", "#ff9a2e", "#ffd9a0"], weather: ["embers", "smoke"], loud: ["a.pogo", "a.thrash", "a.knees", "a.sprint", "a.coil", "a.rocket", "a.pogo", "a.whip", "a.spit", "a.jump", "a.rage", "a.thrash", "a.throw", "a.rock"], easy: ["a.spit", "a.plant", "a.pogo", "a.rock", "a.preach", "a.throw", "a.spit", "a.lean"], crowd: ["c.mosh", "c.jump"], heat: 1 } },
  seventeen: { names: ["xxxtentacion", "xxx tentacion"], vibe: { palette: ["#2f55ff", "#b3123a", "#dfe6ff"], weather: ["rain", "ash"], loud: ["a.bang", "a.scream", "a.jump", "a.headshake", "a.fold", "a.rage"], easy: ["a.low", "a.stand", "a.spread", "a.sky"], crowd: ["c.phone", "c.mosh"], heat: 0.7 } },
  ovation: { names: ["drake"], vibe: { palette: ["#ffb52e", "#7a3cff", "#fff0c8"], weather: ["gold"], loud: ["a.strut", "a.sky", "a.fling", "a.glide", "a.spread"], easy: ["a.preach", "a.lean", "a.strut", "a.glide"], crowd: ["c.sway", "c.fist"], heat: 0.4 } },
  bloom: { names: ["sza"], vibe: { palette: ["#1fd3a6", "#ff7ac0", "#ffe9a8"], weather: ["petals", "fireflies"], loud: ["a.spread", "a.tide", "a.sky", "a.spin"], easy: ["a.stand", "a.tide", "a.lean", "a.low"], crowd: ["c.sway", "c.phone"], heat: 0.15 } },
  acid: { names: ["billie eilish"], vibe: { palette: ["#7dff1a", "#10231a", "#d8ffd0"], weather: ["acid", "smoke"], loud: ["a.jump", "a.shake", "a.crawl", "a.headshake"], easy: ["a.low", "a.crawl", "a.lean", "a.stand"], crowd: ["c.jump2", "c.phone"], heat: 0.5 } },
  nile: { names: ["amr diab", "عمرو دياب"], vibe: { palette: ["#18b8ff", "#ffcf5a", "#ffffff"], weather: ["sand", "gold"], loud: ["a.sky", "a.skip", "a.spread", "a.pump"], easy: ["a.strut", "a.preach", "a.lean", "a.spread"], crowd: ["c.clap", "c.cheer"], heat: 0.35 } },
  cairo: { names: ["tamer hosny", "tamer hosni", "تامر حسني"], vibe: { palette: ["#ff2f5e", "#ffb14a", "#ffe6ea"], weather: ["petals", "gold"], loud: ["a.sky", "a.skip", "a.spin", "a.spread"], easy: ["a.preach", "a.spread", "a.lean", "a.strut"], crowd: ["c.clap", "c.sway"], heat: 0.3 } },
  compton: { names: ["kendrick lamar"], vibe: { palette: ["#e01522", "#2a50c8", "#ffe2b8"], weather: ["smoke", "sparks"], loud: ["a.stomp", "a.box", "a.march", "a.preach", "a.lock"], easy: ["a.preach", "a.stand", "a.strut", "a.lock"], crowd: ["c.fist", "c.chop"], heat: 0.65 } },
  eightmile: { names: ["eminem"], vibe: { palette: ["#6f8fb0", "#d8e4f0", "#ffffff"], weather: ["snow"], loud: ["a.preach", "a.stomp", "a.box", "a.pump", "a.lean"], easy: ["a.preach", "a.lean", "a.strut", "a.low"], crowd: ["c.fist", "c.chop"], heat: 0.6 } },
  dusk: { names: ["the weeknd"], vibe: { palette: ["#ff1c2b", "#7a0cff", "#ffd0a0"], weather: ["sparks", "rain"], loud: ["a.glide", "a.spin", "a.sky", "a.spread"], easy: ["a.glide", "a.stand", "a.lean", "a.tilt"], crowd: ["c.sway", "c.phone"], heat: 0.35 } },
  metro: { names: ["metro boomin"], vibe: { palette: ["#7a1cff", "#ff2a3a", "#ffc07a"], weather: ["sparks", "smoke"], loud: ["a.conduct", "a.stomp", "a.march", "a.pump"], easy: ["a.conduct", "a.stand", "a.lean", "a.strut"], crowd: ["c.bang", "c.jump"], heat: 0.8 } },
  cactus: { names: ["don toliver"], vibe: { palette: ["#a23cff", "#ff5a8a", "#ffe0a0"], weather: ["fireflies", "smoke"], loud: ["a.glide", "a.wings", "a.jump", "a.sky"], easy: ["a.lean", "a.glide", "a.low", "a.tilt"], crowd: ["c.sway", "c.jump2"], heat: 0.5 } },
  posty: { names: ["post malone"], vibe: { palette: ["#ffb020", "#ff5a2a", "#fff2c0"], weather: ["embers", "petals"], loud: ["a.sky", "a.skank", "a.jump", "a.fling"], easy: ["a.lean", "a.stand", "a.preach", "a.strut"], crowd: ["c.cheer", "c.sway"], heat: 0.4 } },
};

const plain = (s: string) => s.normalize("NFKC").toLowerCase().replace(/[.’']/g, "").replace(/\s+/g, " ").trim();
const BY_NAME = new Map<string, FigureId>(FIGURE_IDS.flatMap((id) => FIGURES[id].names.map((n) => [plain(n), id] as const)));
const people = (credit: string): string[] => plain(credit).split(/\s*[,&;/+،]\s*|\s+(?:feat|ft|featuring|with|and|x|×|و)\s+/).map((n) => n.replace(/[()[\]]/g, "").trim());
const guests = (title: string): string => [...title.matchAll(/[([]\s*(?:feat\.?|ft\.?|featuring|with)\s+([^)\]]+)[)\]]|\s(?:feat\.?|ft\.?|featuring)\s+(.+)$/gi)].map((m) => m[1] ?? m[2]).join(", ");
const credited = (artist: string, title: string): FigureId[] => {
  const out: FigureId[] = []; for (const n of [...people(artist), ...people(guests(title))]) { const id = BY_NAME.get(n); if (id && !out.includes(id)) out.push(id); }
  return out;
};
/** The figures for a song, whoever's song it is first. Three at most. */
export const cast = (artist: string, title = ""): FigureId[] => credited(artist, title).slice(0, 3);
/** Where they all go: a producer plays the desk, the rest are out front. */
export function lineup(artist: string, title = ""): { stage: FigureId[]; dj: FigureId | null } {
  const all = credited(artist, title); return { stage: all.filter((id) => id !== "metro").slice(0, 3), dj: all.includes("metro") ? "metro" : null };
}

/** Everybody's vibe at once: a colour, a kind of weather and a gesture from each. */
export function mixVibes(ids: readonly FigureId[]): Vibe | null {
  const v = ids.map((id) => FIGURES[id].vibe); if (!v.length) return null; if (v.length === 1) return v[0];
  const weave = (lists: string[][]) => { const out: string[] = []; for (let i = 0; i < Math.max(...lists.map((l) => l.length)); i++) for (const l of lists) if (l[i] && !out.includes(l[i])) out.push(l[i]); return out; };
  return { palette: [v[0].palette[0], v[1].palette[0], (v[2] ?? v[0]).palette[v[2] ? 0 : 2]], weather: weave(v.map((x) => x.weather)) as Weather[], loud: weave(v.map((x) => x.loud)), easy: weave(v.map((x) => x.easy)), crowd: weave(v.map((x) => x.crowd)), heat: v.reduce((s, x) => s + x.heat, 0) / v.length };
}

/** The album with the other one of him in its sky. */
export const isRodeo = (artist: string, album: string | null | undefined): boolean => cast(artist)[0] === "rodeo" && plain(album ?? "").replace(/[([{].*$/, "").replace(/\s+[-–—]\s.*$/, "").trim() === "rodeo";
