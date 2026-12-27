#!/usr/bin/env node
/**
 * Release with a bigger version number: 3.5.4 -> 3.6.0 or 4.0.0.
 *
 * You don't need this for everyday changes. Every push that changes an app is released by itself with
 * the next small number (.github/workflows/release.yml). This writes the number you choose into the
 * files, commits and pushes, and that push is then released under it.
 *
 *   npm run release -- minor       # 3.5.4 -> 3.6.0
 *   npm run release -- major       # 3.5.4 -> 4.0.0
 *   npm run release -- 3.9.0       # an exact version
 *   npm run release -- minor --dry-run
 */
import { execSync } from "node:child_process";
import { bumped, nextRelease, released, setVersion, written } from "./version.mjs";

const args = process.argv.slice(2), dryRun = args.includes("--dry-run"), how = args.find((a) => !a.startsWith("--")) ?? "minor";
const run = (cmd, opts = {}) => String(execSync(cmd, { stdio: "pipe", encoding: "utf8", ...opts }) ?? "").trim();
const fail = (message) => { console.error(`\n✗ ${message}\n`); process.exit(1); };

run("git fetch --tags --quiet");
if (run("git status --porcelain")) fail("There are changes that aren't committed. Commit them first.");
const branch = run("git rev-parse --abbrev-ref HEAD");
if (branch !== "chillstation-rebuild") fail(`Releases come from chillstation-rebuild, and this is ${branch}.`);
const last = released().filter((t) => /^v\d+\.\d+\.\d+$/.test(t)).map((t) => t.slice(1)).reduce((a, b) => (a && nextRelease(a, [`v${b}`]) === a ? a : b), "") || written();
const version = bumped(last, how);
if (nextRelease(version, released()) !== version) fail(`${version} isn't higher than ${last}, which is already out.`);
console.log(`\nFesti: ${last} -> ${version}`);
if (dryRun) { console.log("(dry run, nothing changed)\n"); process.exit(0); }

setVersion(version);
run(`git commit -am "Release v${version}"`);
run(`git push origin ${branch}`, { stdio: "inherit" });
console.log("\n✓ Pushed. GitHub now tests it, builds every app and publishes them.");
console.log("  Watch it: https://github.com/mjbeefrags-web/FestiFy/actions/workflows/release.yml\n");
