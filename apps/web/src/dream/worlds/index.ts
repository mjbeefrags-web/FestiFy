/** Which file draws which song. Each is fetched when it is nearly time for it. */
import { dose } from "../draw/dose";
import type { WorldDef } from "../draw/kit";
import { DOSES } from "./doses";

const FILES: Record<string, () => Promise<WorldDef>> = {
  velvet: () => import("./velvet").then((m) => m.velvet),
  city: () => import("./city").then((m) => m.city),
  fur: () => import("./fur").then((m) => m.fur),
  bottle: () => import("./bottle").then((m) => m.bottle),
  hills: () => import("./hills").then((m) => m.hills),
  nave: () => import("./nave").then((m) => m.nave),
  jungle: () => import("./jungle").then((m) => m.jungle),
  boardroom: () => import("./boardroom").then((m) => m.boardroom),
  shaft: () => import("./shaft").then((m) => m.shaft),
  stairs: () => import("./stairs").then((m) => m.stairs),
  tide: () => import("./tide").then((m) => m.tide),
  wings: () => import("./wings").then((m) => m.wings),
  vases: () => import("./vases").then((m) => m.vases),
  table: () => import("./table").then((m) => m.table),
  gates: () => import("./gates").then((m) => m.gates),
  road: () => import("./road").then((m) => m.road),
};
export const loadWorld = (name: string): Promise<WorldDef> => { const f = FILES[name]; return f ? f().then((w) => DOSES[name] ? dose(w, DOSES[name]) : w) : Promise.reject(new Error(`No world called ${name}`)); };
export const WORLDS = Object.keys(FILES);
