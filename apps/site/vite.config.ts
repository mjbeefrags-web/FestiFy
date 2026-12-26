import { defineConfig, type Plugin } from "vite";

/** The website's festival has nobody famous in it: the artists' figures stay in the app and out of this build. */
const noFigures: Plugin = {
  name: "no-figures", enforce: "pre",
  transform(code, id) { return /\/festival\/assets\.ts(\?|$)/.test(id.replaceAll("\\", "/")) ? { code: code.replaceAll("./assets/stars/*.", "./assets/no-stars/*."), map: null } : null; },
};

// GitHub Pages serves the site at /<repo>/; a Festi station serves it at /.
export default defineConfig({
  base: process.env.SITE_BASE ?? "/",
  server: { port: 5174 },
  build: { outDir: "dist" },
  plugins: [noFigures],
});
