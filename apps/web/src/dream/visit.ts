/** Which entry in the browser's history is the visit going on now. Each visit has a name of its own, because the browser keeps the entries of earlier ones: one of those must never count, or leaving would land inside again. */
export const insideNow = (state: unknown, visit: string | null): boolean => visit !== null && (state as { dream?: unknown } | null)?.dream === visit;
