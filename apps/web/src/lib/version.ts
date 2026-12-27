/** Is `offered` a higher version than `running`? Anything that isn't x.y.z is not. */
export function isNewer(offered: string | undefined, running: string): boolean {
  const read = (v: string | undefined) => /^(\d+)\.(\d+)\.(\d+)/.exec(v ?? "")?.slice(1).map(Number);
  const a = read(offered), b = read(running);
  if (!a || !b) return false;
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i];
  return false;
}
