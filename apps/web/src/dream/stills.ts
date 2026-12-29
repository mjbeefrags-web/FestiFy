/** One picture of each world, drawn by the dream itself. */
const files = import.meta.glob<string>("./stills/*.webp", { eager: true, query: "?url", import: "default" });
export const stillOf = (key: string): string => files[`./stills/${key}.webp`] ?? "";
