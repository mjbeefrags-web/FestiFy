/** What Blender made for one world (art/dream): a line of JSON saying what is where, then the numbers, each written as the step from the one before. Reading it is pure; no three.js. */
import { unpack } from "../../festival/assets";

export interface Thing { scale: number; position: Int16Array; normal: Int8Array; /** Which paint, how sheltered, which part, a number of its own. */ paint: Uint8Array; index: Uint16Array; pivots: number[][] }
export interface Pack { paints: string[]; things: Record<string, Thing> }

const FILES = import.meta.glob<string>("../assets/*.pack", { query: "?url", import: "default", eager: true });

/** Steps back into numbers, in place. */
function add<T extends Int16Array | Int8Array | Uint8Array | Uint16Array>(a: T, wide: number): T { for (let i = wide; i < a.length; i++) a[i] += a[i - wide]; return a; }

export function readPack(file: ArrayBuffer): Pack {
  const v = new DataView(file); if (v.getUint32(0) !== 0x46455354) throw new Error("That isn't a dream file."); // "FEST"
  const n = v.getUint32(4, true), at = 8 + n, head = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 8, n))) as { paint: string[]; things: Record<string, { scale: number; vertices: number; indices: number; pivots?: number[][] } & Record<"position" | "normal" | "paint" | "index", number>> };
  return { paints: head.paint, things: Object.fromEntries(Object.entries(head.things).map(([name, t]) => { const k = t.vertices * 4; return [name, { scale: t.scale, pivots: t.pivots ?? [], position: add(new Int16Array(file, at + t.position, k), 4), normal: add(new Int8Array(file, at + t.normal, k), 4), paint: add(new Uint8Array(file, at + t.paint, k), 4), index: add(new Uint16Array(file, at + t.index, t.indices), 1) }]; })) };
}

/** A world's own things and some of other worlds', in one set of paints. "horse:mare" is their horse, called mare here. Paints nobody uses are left out, so there is room. */
export function lend(own: Pack, from: readonly (readonly [Pack, readonly string[]])[]): Pack {
  const paints: string[] = [], things: Record<string, Thing> = {};
  const take = (p: Pack, name: string, as: string): void => { const t = p.things[name]; if (!t) throw new Error(`There is no ${name} to borrow.`); const paint = t.paint.slice(), to = new Map<number, number>(); for (let i = 0; i < paint.length; i += 4) { let k = to.get(paint[i]); if (k === undefined) { const n = p.paints[paint[i]]; k = paints.indexOf(n); if (k < 0) k = paints.push(n) - 1; to.set(paint[i], k); } paint[i] = k; } things[as] = { ...t, paint }; };
  for (const name in own.things) take(own, name, name); for (const [p, names] of from) for (const n of names) { const [name, as] = n.split(":"); take(p, name, as ?? name); }
  return { paints, things };
}

const kept = new Map<string, Promise<Pack>>();
/** Loaded once. A failed load is tried again next time. */
export function loadPack(name: string): Promise<Pack> {
  let p = kept.get(name);
  if (!p) { p = fetch(FILES[`../assets/${name}.pack`]).then(async (r) => { if (!r.ok) throw new Error(`${name}: ${r.status}`); return readPack(await unpack(await r.arrayBuffer())); }); kept.set(name, p); p.catch(() => kept.delete(name)); }
  return p;
}
export const forgetPack = (name: string): void => { kept.delete(name); };
