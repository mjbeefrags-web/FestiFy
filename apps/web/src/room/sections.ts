/** The five places in the app. Everything else is a page inside one of them, or kept under More. Pure. */
export const SECTIONS = [
  { to: "/", label: "Listen", icon: "home", pages: [] },
  { to: "/search", label: "Search", icon: "search", pages: ["catalog"] },
  { to: "/library", label: "Your music", icon: "library", pages: ["album", "playlist", "artist", "liked", "shelf"] },
  { to: "/festival", label: "Festival", icon: "tent", pages: ["desk"] },
  { to: "/dream", label: "Dreams", icon: "moon", pages: [] },
] as const;

/** Which of the five a page belongs to. */
export function sectionOf(path: string): string | null {
  const first = path.split("/")[1] ?? "";
  return SECTIONS.find((s) => s.to === `/${first}` || (s.pages as readonly string[]).includes(first))?.to ?? null;
}

/** Where the Back button leads: a step back, or up to the page's section when this is the first page (`idx` is the router's count). */
export function backFrom(path: string, idx: number | undefined): string | -1 {
  return idx ? -1 : sectionOf(path) ?? "/";
}
