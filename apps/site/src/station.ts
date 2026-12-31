/** Turn whatever someone types for their station ("192.168.1.20", "music.example.com", a pasted link) into the address to open. */
export function stationUrl(typed: string): string | null {
  const text = typed.trim();
  if (!text || /\s/.test(text)) return null;
  const scheme = /^([a-z][a-z0-9+.-]*):\/\//i.exec(text)?.[1].toLowerCase();
  if (scheme ? scheme !== "http" && scheme !== "https" : /^[a-z]+:(?!\d)/i.test(text)) return null;
  let url: URL;
  try { url = new URL(scheme ? text : `http://${text}`); } catch { return null; }
  if (!url.hostname || url.username || url.password) return null;
  if (!scheme) {
    if (!atHome(url.hostname)) url.protocol = "https:";
    else if (!url.port) url.port = "8765";
  }
  if (url.pathname === "/pair" && url.searchParams.get("code")) return url.href;
  return `${url.origin}/app/`;
}

/** An IP address, a bare computer name, or a .local name: on the same network, so no certificate. */
function atHome(host: string): boolean {
  return /^[\d.]+$/.test(host) || host.startsWith("[") || !host.includes(".") || /\.(local|lan|home|internal)$/i.test(host);
}

/** Where the desktop app serves the web app on its own computer. */
const HERE = "http://127.0.0.1:8765/app/";

/**
 * Where "Open the web app" goes, and what to call that place. The station that served this page first, then the one this
 * browser opened before, then a public one. After that a computer tries the Festi running on it; a phone has none, so null.
 */
export function webApp(from: { served: string | null; saved: string | null; hosted: string | null; phone: boolean }): { href: string; where: string } | null {
  for (const address of [from.served, from.saved, from.hosted]) {
    const href = address && stationUrl(address);
    if (href) return { href, where: new URL(href).host };
  }
  return from.phone ? null : { href: HERE, where: "this computer" };
}
