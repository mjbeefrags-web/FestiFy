import { useEffect, useState } from "react";
import { api } from "../api/client";
import { native, type UpdateEvent } from "../lib/native";
import { isNewer } from "../lib/version";
import { Icon } from "./Icon";

/** The bar that appears when there is a new version. */
export function UpdatePrompt() {
  return native ? <AppUpdate /> : <WebUpdate />;
}

const CHECK_EVERY = 15 * 60_000;

/** In a browser or on a phone: the station was updated, and this page is still the old one. */
function WebUpdate() {
  const [version, setVersion] = useState<string | null>(null);
  const [later, setLater] = useState<string | null>(null);

  useEffect(() => {
    let last = 0;
    // Asked quietly, apart from the app's own data: a station that is restarting must not disturb the page.
    const check = () => {
      if (document.hidden || Date.now() - last < 20_000) return;
      last = Date.now();
      void api.system().then((s) => setVersion(isNewer(s.version, __FESTI_VERSION__) ? s.version : null)).catch(() => undefined);
    };
    check();
    const timer = setInterval(check, CHECK_EVERY);
    document.addEventListener("visibilitychange", check);
    addEventListener("chill:reconnected", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
      removeEventListener("chill:reconnected", check);
    };
  }, []);

  if (!version || version === later) return null;
  return (
    <div className="updateBar" role="alert">
      <span className="updateSpark"><Icon name="sparkles" /></span>
      <span className="updateText">
        <strong>Festi {version} is here</strong>
        <span>Your queue and your place in the song are kept.</span>
      </span>
      <button className="btn primary" type="button" onClick={() => location.reload()}><Icon name="retry" />Update now</button>
      <button className="iconBtn small" type="button" aria-label="Update later" onClick={() => setLater(version)}><Icon name="close" /></button>
    </div>
  );
}

/** In the desktop app: a new version has downloaded, and a restart opens it. */
function AppUpdate() {
  const [event, setEvent] = useState<UpdateEvent | null>(null);
  const [installing, setInstalling] = useState(false);

  useEffect(() => native?.onUpdate(setEvent), []);

  if (!event || event.status === "available") return null;

  if (event.status === "downloading") {
    return (
      <div className="updateBar isDownloading" role="status">
        <span className="spinner" />
        <span className="updateText"><strong>Downloading update…</strong>{typeof event.percent === "number" ? ` ${event.percent}%` : ""}</span>
      </div>
    );
  }

  const restart = () => {
    setInstalling(true);
    void native?.installUpdate().finally(() => setInstalling(false));
  };
  return (
    <div className="updateBar" role="alert">
      <span className="updateSpark"><Icon name="sparkles" /></span>
      <span className="updateText">
        <strong>Festi {event.version} is ready</strong>
        <span>Restart to use it. It takes a few seconds, and your music stays.</span>
      </span>
      <button className="btn primary" type="button" disabled={installing} onClick={restart}>
        <Icon name="retry" />{installing ? "Restarting…" : "Restart to update"}
      </button>
    </div>
  );
}
