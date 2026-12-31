import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { version } from "./package.json";

const server = process.env.CHILL_SERVER ?? "http://127.0.0.1:8765";

/** FESTI_PUBLIC=1 builds the app for a public address: the artists' figures and their names stay out of it, as on the website. */
const open = process.env.FESTI_PUBLIC === "1";
/** FESTI_ALONE=/some/path/ builds it as a plain website at that path, with no server: the browser asks the catalog itself (src/visitor/alone.ts). */
const alone = process.env.FESTI_ALONE;
if (alone && !open) throw new Error("FESTI_ALONE is a public address: build it with FESTI_PUBLIC=1.");
const policy = "default-src 'self'; script-src 'self'; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob: https:; media-src 'self' blob: https:; connect-src 'self' blob: data: https:; object-src 'none'; base-uri 'none'; form-action 'self'";
const rules: Plugin = { name: "rules", transformIndexHtml: () => [{ tag: "meta", attrs: { "http-equiv": "Content-Security-Policy", content: policy }, injectTo: "head-prepend" }] };
const noFigures: Plugin = {
  name: "no-figures", enforce: "pre",
  transform(code, id) {
    const file = id.replaceAll("\\", "/").split("?")[0], swap = (from: string, to: string) => { if (!code.includes(from)) this.error(`${from} is gone from ${file}: the figures would be in the public build.`); return { code: code.replaceAll(from, to), map: null }; };
    if (file.endsWith("/festival/assets.ts")) return swap("./assets/stars/*.", "./assets/no-stars/*.");
    if (file.endsWith("/show/figures.ts")) return swap("new Map<string, FigureId>(FIGURE_IDS.flatMap(", "new Map<string, FigureId>(([] as FigureId[]).flatMap(");
    return null;
  },
};

// The app is served by the ChillStation server at /app/. In development Vite
// proxies the API to a running server (python -m chillstation serve).
export default defineConfig({
  base: alone ?? "/app/",
  plugins: [react(), ...(open ? [noFigures] : []), ...(alone ? [rules] : [])],
  define: { __FESTI_VERSION__: JSON.stringify(version), __FESTI_ALONE__: JSON.stringify(Boolean(alone)) },
  server: {
    port: 5173,
    proxy: {
      "/api": { target: server, changeOrigin: false },
      "/pair": { target: server, changeOrigin: false },
    },
  },
  build: {
    outDir: "dist",
    sourcemap: !open,
    assetsInlineLimit: (file) => (file.endsWith("Worklet.js") ? false : undefined), // a public app only runs code from its own files
    rollupOptions: {
      output: {
        manualChunks: { react: ["react", "react-dom", "react-router"], three: ["three"] },
      },
    },
  },
});
