// The window must never stay blank: not on a computer without 3D graphics, and not when the page dies.
// Runs the real shell on an empty throwaway library:  npm test -w apps/desktop  (build apps/web first)
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { app, BrowserWindow } = require("electron");

const data = fs.mkdtempSync(path.join(os.tmpdir(), "festi-test-"));
process.env.CHILL_STARTER = "false"; // no downloads
process.argv.push("--hidden", `--data-dir=${data}`);
app.commandLine.appendSwitch("disable-3d-apis"); // a computer whose graphics can't do WebGL
app.commandLine.appendSwitch("disable-gpu");
app.commandLine.appendSwitch("disable-software-rasterizer");
app.commandLine.appendSwitch("mute-audio");
app.setJumpList = () => "ok"; // leave the installed app's taskbar menu alone
app.setAppUserModelId = () => {};
require("../src/main.js");

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(what, test) {
  for (let i = 0; i < 240; i++) { if (await test()) return; await wait(250); }
  throw new Error(`Timed out waiting for ${what}`);
}

/** Two silent seconds of audio: enough to have something playing. */
function wav() {
  const samples = 16000, b = Buffer.alloc(44 + samples);
  b.write("RIFF", 0); b.writeUInt32LE(36 + samples, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(8000, 24); b.writeUInt32LE(8000, 28); b.writeUInt16LE(1, 32); b.writeUInt16LE(8, 34); b.write("data", 36); b.writeUInt32LE(samples, 40);
  return b.fill(128, 44);
}

app.whenReady().then(async () => {
  let failed = null;
  try {
    await until("a window", () => BrowserWindow.getAllWindows().length);
    const page = BrowserWindow.getAllWindows()[0].webContents;
    // A script sent to a page that dies never answers, so don't wait for it for ever.
    const js = (code) => Promise.race([page.executeJavaScript(code), wait(5000).then(() => { throw new Error("The page didn't answer"); })]);
    const alive = async () => page.getURL().startsWith("http://127.0.0.1:") && !page.isLoading()
      && await js("!!document.querySelector('[aria-label=\"Go back\"]')").catch(() => false);
    await until("the app", alive);
    if (await js("!!document.createElement('canvas').getContext('webgl2')")) throw new Error("This test needs WebGL to be off");

    const form = new FormData();
    form.append("files", new Blob([wav()]), "Silence.wav");
    const [track] = await (await fetch(`${new URL(page.getURL()).origin}/api/v1/library/upload`, { method: "POST", body: form })).json();
    page.send("command", `play-track:${track.id}`);
    await until("the song", () => js("!document.querySelector('[aria-label=\"Open full-screen player\"]')?.disabled && !/Nothing playing/.test(document.querySelector('.dock').innerText)"));

    for (const view of ["visualizer", "festival"]) {
      await js(`localStorage.setItem("chill.stage", "${view}")`);
      await js("document.querySelector('[aria-label=\"Open full-screen player\"]').click()");
      await until(`the full-screen player (${view})`, () => js("!!document.querySelector('.stage')"));
      await wait(1500);
      if (!await alive()) throw new Error(`Without WebGL, the ${view} took the whole app away`);
      if (!await js("!!document.querySelector('.stage .stageArt')")) throw new Error(`Without WebGL, the ${view} should become the cover`);
      await js("document.querySelector('[aria-label=\"Close full-screen player\"]').click()");
      await until("the player to close", () => js("!document.querySelector('.stage')"));
    }

    const gone = new Promise((r) => page.once("render-process-gone", r));
    const back = new Promise((r) => page.once("did-finish-load", r));
    page.forcefullyCrashRenderer();
    await gone;
    await Promise.race([back, wait(20000).then(() => { throw new Error("The window stayed blank after its page crashed"); })]);
    await until("the app to come back after its page crashed", alive);
  } catch (err) { failed = err; }
  console.log(failed ? `FAIL ${failed.message}` : "PASS the window never stays blank");
  process.exitCode = failed ? 1 : 0;
  app.once("quit", () => { try { fs.rmSync(data, { recursive: true, force: true }); } catch { /* still in use */ } });
  app.quit();
});
