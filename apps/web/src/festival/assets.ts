/**
 * What Blender made (art/festival in the repository): the people, their moves, and the stage. Two small
 * files, each a line of JSON saying what is where, then the numbers. Reading them is pure; no three.js.
 */
import peopleUrl from "./assets/people.pack?url";
import stageUrl from "./assets/stage.pack?url";
import summitUrl from "./assets/summit.pack?url";
import deskUrl from "./assets/desk.pack?url";
import handUrl from "./assets/hand.pack?url";
import propsUrl from "./assets/props.pack?url";
import treeUrl from "./assets/tree.pack?url";
import cityUrl from "./assets/city.pack?url";
import type { FigureId } from "../show/figures";
import type { SetId } from "./sets";

/** Everybody with a body of their own. The mind is the giant one over Rodeo. */
export type StarId = FigureId | "mind";
const BODIES = import.meta.glob<string>("./assets/stars/*.pack", { query: "?url", import: "default", eager: true }), DRAWINGS = import.meta.glob<string>("./assets/stars/*.webp", { query: "?url", import: "default", eager: true });
export const drawingOf = (id: StarId): string => DRAWINGS[`./assets/stars/${id}.webp`];
/** The finer figures (art/festival/toybox.py) come with three pictures: their colour, which way every speck looks, and how rough, sheltered and metallic it is. */
export interface Sheets { colour: string; normal: string; gloss: string }
export function sheetsOf(id: StarId): Sheets | null { const of = (k: string) => DRAWINGS[`./assets/stars/${id}.${k}.webp`]; return of("colour") ? { colour: of("colour"), normal: of("normal"), gloss: of("gloss") } : null; }
export const isToy = (id: StarId): boolean => sheetsOf(id) !== null;

export interface Clip { /** First row in the table of poses. */ row: number; frames: number; beats: number; /** Played through once, not looped. */ once: boolean; /** Metres of ground one loop covers. */ travel: number }
export interface Shape { position: Int16Array; normal: Int8Array; bone: Uint8Array; weight: Uint8Array; paint: Uint8Array; index: Uint16Array; /** Where each point is on the figure's own pictures, if it has any. */ uv?: Uint16Array }
export interface People {
  /** Frames to a beat. */ step: number; scale: number; shift: number; bones: string[]; rows: number;
  meshes: Record<string, Shape>; moves: Record<string, Clip>; /** Per row, per bone: a turn, then a shift. */ poses: Int16Array;
  /** Where a point of the resting body is in one pose. */
  point(row: number, bone: string, p: readonly number[]): [number, number, number];
  bone(row: number, bone: string): { at: number[] };
}
/** One performer: near and far, and the colour of each of their materials (three numbers each, linear). They bend and move with everybody else's bones. */
export interface Star { scale: number; dye: number[]; meshes: Shape[]; /** The left eye of a finer figure: across, up, forward, and how big. */ eye?: number[] }
/** The tree: every point knows when it is born (the fourth number) and the middle of the branch it grows out of. */
export interface TreeShape { scale: number; position: Int16Array; core: Int16Array; normal: Int8Array; paint: Uint8Array; index: Uint32Array }
export interface StageShape { scale: number; position: Int16Array; normal: Int8Array; paint: Uint8Array; index: Uint32Array }

function open(file: ArrayBuffer): { head: Record<string, unknown>; at: number } {
  const v = new DataView(file);
  if (v.getUint32(0) !== 0x46455354) throw new Error("That isn't a festival file."); // "FEST"
  const n = v.getUint32(4, true);
  return { head: JSON.parse(new TextDecoder().decode(new Uint8Array(file, 8, n))) as Record<string, unknown>, at: 8 + n };
}

type Laid = { vertices: number; indices: number } & Record<Exclude<keyof Shape, "uv">, number> & { uv?: number };
const shape = (file: ArrayBuffer, at: number, m: Laid): Shape => ({
  position: new Int16Array(file, at + m.position, m.vertices * 4), normal: new Int8Array(file, at + m.normal, m.vertices * 4), bone: new Uint8Array(file, at + m.bone, m.vertices * 4),
  weight: new Uint8Array(file, at + m.weight, m.vertices * 4), paint: new Uint8Array(file, at + m.paint, m.vertices * 4), index: new Uint16Array(file, at + m.index, m.indices), ...(m.uv === undefined ? {} : { uv: new Uint16Array(file, at + m.uv, m.vertices * 2) }),
});
export function readStar(file: ArrayBuffer): Star {
  const { head, at } = open(file), h = head as unknown as { scale: number; dye: number[]; eye?: number[]; meshes: Record<string, Laid> };
  return { scale: h.scale, dye: h.dye, eye: h.eye, meshes: ["0", "1"].map((k) => shape(file, at, h.meshes[k])) };
}
export function readTree(file: ArrayBuffer): TreeShape {
  const { head, at } = open(file), h = head as unknown as Record<"scale" | "vertices" | "indices" | "position" | "core" | "normal" | "paint" | "index", number>, n = h.vertices * 4;
  return { scale: h.scale, position: new Int16Array(file, at + h.position, n), core: new Int16Array(file, at + h.core, n), normal: new Int8Array(file, at + h.normal, n), paint: new Uint8Array(file, at + h.paint, n), index: new Uint32Array(file, at + h.index, h.indices) };
}

export function readPeople(file: ArrayBuffer): People {
  const { head, at } = open(file), h = head as unknown as Omit<People, "meshes" | "poses"> & { poses: number; meshes: Record<string, Laid> };
  const poses = new Int16Array(file, at + h.poses, h.rows * h.bones.length * 8), meshes: Record<string, Shape> = {};
  for (const [name, m] of Object.entries(h.meshes)) meshes[name] = shape(file, at, m);
  const cell = (row: number, bone: string) => (row * h.bones.length + h.bones.indexOf(bone)) * 8;
  const bone = (row: number, b: string) => ({ at: [...poses.subarray(cell(row, b), cell(row, b) + 8)].map((v, i) => (v / 32767) * (i > 3 ? h.shift : 1)) });
  return { ...h, poses, meshes, bone, point(row, b, [x, y, z]) {
    const [qx, qy, qz, qw, sx, sy, sz] = bone(Math.round(row), b).at, tx = 2 * (qy * z - qz * y), ty = 2 * (qz * x - qx * z), tz = 2 * (qx * y - qy * x);
    return [x + qw * tx + qy * tz - qz * ty + sx, y + qw * ty + qz * tx - qx * tz + sy, z + qw * tz + qx * ty - qy * tx + sz];
  } };
}

export function readStage(file: ArrayBuffer): StageShape {
  const { head, at } = open(file), h = head as unknown as { scale: number; vertices: number; indices: number; position: number; normal: number; paint: number; index: number };
  return { scale: h.scale, position: new Int16Array(file, at + h.position, h.vertices * 4), normal: new Int8Array(file, at + h.normal, h.vertices * 4), paint: new Uint8Array(file, at + h.paint, h.vertices * 4), index: new Uint32Array(file, at + h.index, h.indices) };
}

/** Which row of the table a move is on at this beat (between two rows: a bit of each). For a move played once, `u` is how far through it is. */
export function rowAt(m: Clip, beat: number, u?: number): number {
  if (m.once) return m.row + Math.max(0, Math.min(1, u ?? 0)) * (m.frames - 1);
  const f = (beat * m.frames) / m.beats % m.frames;
  return m.row + (f < 0 ? f + m.frames : f);
}

async function get(url: string): Promise<ArrayBuffer> { const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`); return unpack(await r.arrayBuffer()); }
/** The files are gzipped. A server that says so has already had them unzipped by the browser, so look before unzipping. */
export async function unpack(file: ArrayBuffer): Promise<ArrayBuffer> {
  const [a, b] = new Uint8Array(file, 0, 2);
  return a === 0x1f && b === 0x8b ? new Response(new Blob([file]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer() : file;
}
const STAGES: Record<SetId, string> = { ribcage: stageUrl, summit: summitUrl };
let people: Promise<People> | null = null; const stages: Partial<Record<SetId, Promise<StageShape>>> = {};
/** Loaded once, shared by every festival on the page. A failed load is tried again next time. */
export const loadPeople = (): Promise<People> => (people ??= get(peopleUrl).then(readPeople).catch((e: unknown) => { people = null; throw e; }));
export const loadStage = (id: SetId = "ribcage"): Promise<StageShape> => (stages[id] ??= get(STAGES[id]).then(readStage).catch((e: unknown) => { delete stages[id]; throw e; }));
const once = <T>(make: () => Promise<T>) => { let p: Promise<T> | null = null; return () => (p ??= make().catch((e: unknown) => { p = null; throw e; })); };
export const loadTree = once(() => get(treeUrl).then(readTree)), loadCity = once(() => get(cityUrl).then(readTree)), loadHand = once(() => get(handUrl).then(readStage)), loadDesk = once(() => get(deskUrl).then(readStage));
/** The things in the chaos bag, by name (art/festival/props.py), and what each number of theirs is painted: red, green, blue, and how much it shines by itself. */
export type Prop = "duck" | "ship" | "moon" | "moon.lids" | "moon.mouth" | "bottle" | "star" | "beach" | "sign" | "whale" | "lantern";
export function readProps(file: ArrayBuffer): { paint: number[]; things: Record<Prop, StageShape> } {
  const { head, at } = open(file), h = head as unknown as { paint: number[]; things: Record<Prop, Record<"scale" | "vertices" | "indices" | "position" | "normal" | "paint" | "index", number>> };
  return { paint: h.paint, things: Object.fromEntries(Object.entries(h.things).map(([k, m]) => { const n = m.vertices * 4; return [k, { scale: m.scale, position: new Int16Array(file, at + m.position, n), normal: new Int8Array(file, at + m.normal, n), paint: new Uint8Array(file, at + m.paint, n), index: new Uint32Array(file, at + m.index, m.indices) }]; })) as Record<Prop, StageShape> };
}
export const loadProps = once(() => get(propsUrl).then(readProps));
const stars: Partial<Record<StarId, () => Promise<Star>>> = {};
export const loadStar = (id: StarId): Promise<Star> => (stars[id] ??= once(() => get(BODIES[`./assets/stars/${id}.pack`]).then(readStar)))();
