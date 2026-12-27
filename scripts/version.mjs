#!/usr/bin/env node
/**
 * Which version a release is, and writing it everywhere it has to be. Used by .github/workflows/release.yml:
 *
 *   node scripts/version.mjs next         # print the version this push will be released as
 *   node scripts/version.mjs set 3.5.1    # write it into every file that carries it
 */
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const JSON_FILES = ["package.json", "apps/web/package.json", "apps/site/package.json", "apps/desktop/package.json"];
const INIT_PY = "backend/chillstation/__init__.py";

const parts = (v) => /^v?(\d+)\.(\d+)\.(\d+)$/.exec(v)?.slice(1).map(Number) ?? null;
const higher = (a, b) => { for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i]; return false; };

/** `written`: the version in the files. `tags`: everything already released. */
export function nextRelease(written, tags) {
  const mine = parts(written), out = tags.map(parts).filter(Boolean).reduce((x, v) => (!x || higher(v, x) ? v : x), null);
  if (!mine) throw new Error(`"${written}" isn't a version`);
  return (!out || higher(mine, out) ? mine : [out[0], out[1], out[2] + 1]).join(".");
}

export function bumped(current, how) {
  const [major, minor, patch] = parts(current);
  if (parts(how)) return parts(how).join(".");
  if (how === "major") return `${major + 1}.0.0`;
  if (how === "minor") return `${major}.${minor + 1}.0`;
  if (how === "patch") return `${major}.${minor}.${patch + 1}`;
  throw new Error(`Unknown bump "${how}". Use patch | minor | major | x.y.z`);
}

export const written = () => JSON.parse(readFileSync(join(root, "package.json"), "utf8")).version;
export const released = () => execFileSync("git", ["tag", "-l", "v*"], { cwd: root, encoding: "utf8" }).split("\n");

export function setVersion(version) {
  if (!parts(version)) throw new Error(`"${version}" isn't a version`);
  for (const [files, find] of [[JSON_FILES, /("version":\s*")\d+\.\d+\.\d+(")/], [[INIT_PY], /(__version__\s*=\s*")\d+\.\d+\.\d+(")/]]) for (const file of files) {
    const path = join(root, file), text = readFileSync(path, "utf8");
    if (!find.test(text)) throw new Error(`Couldn't find a version in ${file}`);
    writeFileSync(path, text.replace(find, `$1${version}$2`));
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [what, version] = process.argv.slice(2);
  if (what === "next") console.log(nextRelease(written(), released()));
  else if (what === "set") { setVersion(version); console.log(`Every file says ${version}`); }
  else { console.error("Use: version.mjs next | set <x.y.z>"); process.exit(1); }
}
