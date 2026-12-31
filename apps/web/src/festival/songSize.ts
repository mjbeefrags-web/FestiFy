/**
 * Which songs are small enough to analyse. Analysing means decoding the whole song at once, and decoded sound is
 * big: about 23 MB a minute. A three-hour mix or an audiobook needs gigabytes, which kills the page and leaves the
 * window blank. Those are played by ear instead, like a song that can't be analysed.
 */
export const MAX_SECONDS = 12 * 60;
const MAX_BYTES = 200e6;         // a long lossless song
const MAX_BYTES_UNKNOWN = 15e6;  // when nobody knows how long it is: about 12 minutes at the usual quality

/** The largest file worth decoding for a song this long. 0: don't even fetch it. */
export function byteLimit(seconds: number | null | undefined): number {
  if (!seconds || !Number.isFinite(seconds)) return MAX_BYTES_UNKNOWN;
  return seconds > MAX_SECONDS ? 0 : MAX_BYTES;
}

/** The whole file, or null as soon as it turns out to be larger than `limit`. */
export async function readUpTo(res: Response, limit: number): Promise<ArrayBuffer | null> {
  if (Number(res.headers.get("content-length") ?? 0) > limit) { void res.body?.cancel(); return null; }
  if (!res.body) return null;
  const reader = res.body.getReader(), parts: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > limit) { void reader.cancel(); return null; }
    parts.push(value);
  }
  const all = new Uint8Array(size);
  let at = 0;
  for (const p of parts) { all.set(p, at); at += p.length; }
  return all.buffer;
}
