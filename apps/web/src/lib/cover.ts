/** Album covers at the size they're shown. The server keeps copies this wide (backend services/covers.py). */
const WIDTHS = [96, 320, 640] as const;
const OURS = /^\/api\/v1\/albums\/\d+\/cover\?/;

/** The cover at most this wide. Pictures from anywhere but the library come back unchanged. */
export function coverAt(src: string, width: (typeof WIDTHS)[number]): string {
  return OURS.test(src) ? `${src}&w=${width}` : src;
}

/** Every size of a library cover, for `srcset`: the browser picks the one that fits the space and the screen. */
export function coverSet(src: string): string | undefined {
  return OURS.test(src) ? WIDTHS.map((w) => `${coverAt(src, w)} ${w}w`).join(", ") : undefined;
}
