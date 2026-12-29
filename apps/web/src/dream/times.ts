/**
 * When every word of the album lands, measured from the recordings on somebody's own computer (art/dream/words.py). Only
 * numbers: which second, how long, how loud. The words themselves are never here; they come from the lyrics service as the
 * song plays, and a line is matched to its numbers by when it starts and how many words it has.
 */
import type { Times } from "./words";

const files = import.meta.glob<{ default: Times }>("./times/*.json");
export async function timesOf(key: string): Promise<Times | null> { const get = files[`./times/${key}.json`]; if (!get) return null; try { return (await get()).default; } catch { return null; } }
