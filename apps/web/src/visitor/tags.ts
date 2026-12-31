/** What a song file says about itself: MP3 (ID3), M4A and FLAC. Read here, so a visitor's songs never leave their browser. Pure. */
export interface Tags { title?: string; artist?: string; albumArtist?: string; album?: string; number?: number; year?: number; picture?: { type: string; bytes: Uint8Array<ArrayBuffer> } }

const text = (b: Uint8Array, as: string) => new TextDecoder(as).decode(b).replace(/\0+$/, "").trim();
const name4 = (b: Uint8Array, at: number) => String.fromCharCode(b[at], b[at + 1], b[at + 2], b[at + 3]);
const whole = (s: string | undefined): number | undefined => { const n = parseInt(s ?? "", 10); return n > 0 ? n : undefined; };
/** Only what was found. */
const found = (t: Tags): Tags => Object.fromEntries(Object.entries(t).filter(([, v]) => v !== undefined && v !== "")) as Tags;

export function readTags(file: ArrayBuffer): Tags {
  const b = new Uint8Array(file);
  if (b.length < 12) return {};
  try {
    if (name4(b, 0).startsWith("ID3")) return found(readId3(b));
    if (name4(b, 0) === "fLaC") return found(readFlac(b));
    if (name4(b, 4) === "ftyp") return found(readM4a(b));
  } catch { /* cut short, or not what it says it is */ }
  return {};
}

/** How much of the start of a file holds its tags. An M4A may keep them at the very end. */
export async function headOf(file: Blob): Promise<ArrayBuffer> {
  const b = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (b.length >= 12 && name4(b, 0).startsWith("ID3")) return file.slice(0, 10 + safe(b, 6)).arrayBuffer();
  if (b.length >= 12 && name4(b, 4) === "ftyp") return file.arrayBuffer();
  return file.slice(0, 16_000_000).arrayBuffer();
}

const safe = (b: Uint8Array, at: number) => (b[at] & 127) << 21 | (b[at + 1] & 127) << 14 | (b[at + 2] & 127) << 7 | b[at + 3] & 127;

function readId3(b: Uint8Array): Tags {
  const v = b[3], view = new DataView(b.buffer), end = Math.min(b.length, 10 + safe(b, 6)), t: Tags = {}, words: Record<string, string> = {};
  if (v < 3) return t; // before 1998: the file's name will do
  let at = 10;
  if (b[5] & 0x40) at += v === 4 ? safe(b, 10) : view.getUint32(10) + 4;
  while (at + 10 <= end && b[at]) {
    const id = name4(b, at), size = v === 4 ? safe(b, at + 4) : view.getUint32(at + 4), from = at + 10, to = from + size;
    if (!size || to > b.length) break;
    const how = ["windows-1252", "utf-16", "utf-16be", "utf-8"][b[from]];
    if (id[0] === "T" && id !== "TXXX" && how) words[id] = text(b.subarray(from + 1, to), how).split("\0")[0].trim();
    else if (id === "APIC" && how && !t.picture) {
      let p = b.indexOf(0, from + 1); const type = text(b.subarray(from + 1, p), "latin1");
      p += 2; // past the kind of picture, to what it is called
      const wide = b[from] === 1 || b[from] === 2;
      if (wide) { while (p + 1 < to && (b[p] || b[p + 1])) p += 2; p += 2; } else { while (p < to && b[p]) p++; p++; }
      if (p < to) t.picture = { type: type.includes("/") ? type : "image/jpeg", bytes: b.slice(p, to) };
    }
    at = to;
  }
  return { ...t, title: words.TIT2, artist: words.TPE1, albumArtist: words.TPE2, album: words.TALB, number: whole(words.TRCK), year: whole(words.TDRC ?? words.TYER) };
}

function readM4a(b: Uint8Array): Tags {
  const view = new DataView(b.buffer), t: Tags = {};
  const each = (from: number, to: number, see: (name: string, from: number, to: number) => void) => {
    for (let at = from; at + 8 <= to;) {
      let size = view.getUint32(at), skip = 8;
      if (size === 1) { size = view.getUint32(at + 8) * 2 ** 32 + view.getUint32(at + 12); skip = 16; } else if (size === 0) size = to - at;
      if (size < skip) break;
      see(name4(b, at + 4), at + skip, Math.min(to, at + size)); at += size;
    }
  };
  const item = (name: string, from: number, to: number) => each(from, to, (n, f, end) => {
    if (n !== "data") return;
    const kind = view.getUint32(f), at = f + 8, word = () => text(b.subarray(at, end), "utf-8");
    if (name === "\xa9nam") t.title = word(); else if (name === "\xa9ART") t.artist = word(); else if (name === "aART") t.albumArtist = word(); else if (name === "\xa9alb") t.album = word();
    else if (name === "\xa9day") t.year = whole(word()); else if (name === "trkn") t.number = view.getUint16(at + 2) || undefined;
    else if (name === "covr" && !t.picture) t.picture = { type: kind === 14 ? "image/png" : "image/jpeg", bytes: b.slice(at, end) };
  });
  const walk = (name: string, from: number, to: number): void => {
    if (name === "moov" || name === "udta") each(from, to, walk);
    else if (name === "meta") each(from + 4, to, walk);
    else if (name === "ilst") each(from, to, item);
  };
  each(0, b.length, walk);
  return t;
}

function readFlac(b: Uint8Array): Tags {
  const view = new DataView(b.buffer), t: Tags = {}, words: Record<string, string> = {};
  for (let at = 4, last = false; !last && at + 4 <= b.length;) {
    last = b[at] > 127;
    const kind = b[at] & 127, size = b[at + 1] << 16 | b[at + 2] << 8 | b[at + 3]; let p = at + 4; at = p + size;
    if (at > b.length) break;
    if (kind === 4) {
      p += 4 + view.getUint32(p, true);
      for (let n = view.getUint32(p, true), i = 0, q = p + 4; i < n && q + 4 <= at; i++) {
        const size = view.getUint32(q, true), said = text(b.subarray(q + 4, q + 4 + size), "utf-8"), eq = said.indexOf("=");
        if (eq > 0) words[said.slice(0, eq).toUpperCase()] ??= said.slice(eq + 1); q += 4 + size;
      }
    } else if (kind === 6 && !t.picture) {
      const typeLong = view.getUint32(p + 4), type = text(b.subarray(p + 8, p + 8 + typeLong), "latin1"); p += 8 + typeLong;
      p += 4 + view.getUint32(p) + 16;
      t.picture = { type: type || "image/jpeg", bytes: b.slice(p + 4, p + 4 + view.getUint32(p)) };
    }
  }
  return { ...t, title: words.TITLE, artist: words.ARTIST, albumArtist: words.ALBUMARTIST, album: words.ALBUM, number: whole(words.TRACKNUMBER), year: whole(words.DATE) };
}

/** "03 - Daft Punk - One More Time.mp3" → who and what. */
export function fromName(file: string): { artist: string; title: string } {
  const bare = file.replace(/\.[^.]+$/, "").replace(/_/g, " ").replace(/^\d{1,3}\s*[.-]\s+/, "").trim(), [first, ...rest] = bare.split(/\s+[-–—]\s+/);
  return rest.length ? { artist: first, title: rest.join(" - ") } : { artist: "", title: bare };
}
