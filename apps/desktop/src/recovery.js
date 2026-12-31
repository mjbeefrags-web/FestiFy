// What to do when the page, or the graphics process that draws it, dies. Electron leaves the window
// empty in that case, so without this one crash means a blank window until somebody restarts the app.

const WINDOW = 2 * 60 * 1000; // crashes further apart than this don't count as the same trouble
const LIMIT = 3;
const EMPTY = 8000; // how long a loaded page may stay empty

/** Counts failures close together. hit() is true once there have been LIMIT of them. */
class Streak {
  constructor(limit = LIMIT, within = WINDOW) { this.limit = limit; this.within = within; this.times = []; }
  hit(now = Date.now()) {
    this.times = [...this.times.filter((t) => now - t < this.within), now];
    return this.times.length >= this.limit;
  }
}

/** The page process died: "reload" it, restart without the graphics card ("safe"), or give up and say so ("explain"). */
function afterPageCrash({ repeated, safe }) {
  if (!repeated) return "reload";
  return safe ? "explain" : "safe";
}

/** The graphics process died. Chromium starts a new one by itself, so only step in when it keeps dying. */
function afterGraphicsCrash({ repeated, safe }) {
  return repeated && !safe ? "safe" : "nothing";
}

const REPLACED = -3, ASLEEP = -331; // Chromium's ERR_ABORTED and ERR_NETWORK_IO_SUSPENDED

/** The page didn't load: "ignore" (another load took over), "later" (Windows is asleep, nothing is wrong), or "retry". */
const afterFailedLoad = (code) => (code === REPLACED ? "ignore" : code === ASLEEP ? "later" : "retry");

/** A timer that rang long after it was set: the computer slept in between, so what it was going to check means nothing. */
const sleptThrough = (set, wait, now = Date.now()) => now - set > wait + 4000;

/** Safe graphics last until the next version, which gets a fresh try with the graphics card. */
const isSafe = (saved, version) => Boolean(saved) && saved === version;

/**
 * Watch a window. `home()` is the app's address ("" until the server is up), `restartSafe()` restarts without the
 * graphics card, `explain(message)` shows a page with a reason and a way on.
 */
function watch(win, { home, isSafeNow, restartSafe, explain, log, ask }) {
  const contents = win.webContents, crashes = new Streak(), failures = new Streak(5), empties = new Streak(2);
  const load = () => { if (!win.isDestroyed() && home()) contents.loadURL(home()).catch(() => undefined); };
  const inApp = () => Boolean(home()) && !win.isDestroyed() && contents.getURL().startsWith(home());

  contents.on("render-process-gone", (_e, details) => {
    log(`page process gone: ${details.reason} (${details.exitCode})`);
    if (details.reason === "clean-exit" || !home()) return;
    const next = afterPageCrash({ repeated: crashes.hit(), safe: isSafeNow() });
    if (next === "reload") setTimeout(load, 300);
    else if (next === "safe") restartSafe("the page kept crashing");
    else explain("Festi keeps closing on this computer.");
  });

  contents.on("did-fail-load", (_e, code, text, url, isMainFrame) => {
    const next = afterFailedLoad(code);
    if (!isMainFrame || next === "ignore" || !home() || !url.startsWith(home())) return;
    if (next === "later") { setTimeout(load, 5000); return; }
    log(`couldn't load ${url}: ${text} (${code})`);
    if (failures.hit()) explain(`Festi couldn't open its own page (${text}).`);
    else setTimeout(load, 1000);
  });

  contents.on("preload-error", (_e, file, err) => log(`preload failed: ${file}: ${err.stack ?? err}`));
  contents.on("console-message", (e) => { if (e.level === "error") log(`page: ${String(e.message).slice(0, 2000)}`); });

  // The page loaded but nothing ever appeared in it.
  let check = null;
  const look = () => {
    clearTimeout(check);
    if (!inApp()) return;
    const set = Date.now();
    check = setTimeout(async () => {
      if (!inApp()) return;
      if (sleptThrough(set, EMPTY)) return look();
      const empty = await contents.executeJavaScript("!document.getElementById('root')?.childElementCount").catch(() => false);
      if (!empty || !inApp()) return;
      log("the page is empty");
      if (empties.hit()) explain("Festi opened, but its page stayed empty.");
      else contents.reloadIgnoringCache();
    }, EMPTY);
  };
  contents.on("did-finish-load", look);

  let asking = false;
  win.on("unresponsive", async () => {
    log("the page stopped answering");
    if (asking) return;
    asking = true;
    const reload = await ask();
    asking = false;
    if (reload && !win.isDestroyed()) { contents.forcefullyCrashRenderer(); } // render-process-gone loads it again
  });
}

module.exports = { Streak, afterPageCrash, afterGraphicsCrash, afterFailedLoad, sleptThrough, isSafe, watch };
