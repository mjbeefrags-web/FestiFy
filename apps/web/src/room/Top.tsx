/** The five names across the top, the same five under your thumb on a phone, and everything else under More. */
import { Link, useLocation, useNavigate } from "react-router";
import { useDownloads, useSystem } from "../api/hooks";
import { FestRing } from "../components/FestRing";
import { Icon } from "../components/Icon";
import { type MenuItem, openMenu } from "../components/ui";
import { AddSongs, GET_FESTI, useVisitor } from "../components/Visitor";
import { go, newPlaylist } from "../lib/actions";
import { plural } from "../lib/format";
import { isDesktop } from "../lib/native";
import { alive } from "../player/vibe";
import { backFrom, SECTIONS, sectionOf } from "./sections";

function useMore(): () => MenuItem[] {
  const visitor = useVisitor(), { data } = useSystem();
  const to = (path: string, label: string, icon: string): MenuItem => ({ label, icon, onSelect: () => go(path) });
  return () => [
    ...(visitor ? [] : [
      { label: "New playlist", icon: "plus", onSelect: () => void newPlaylist() }, to("/import", "Import from another app", "link"), to("/downloads", "Downloads", "download"),
      { label: "", separator: true }, { label: "From what you play", heading: true },
      to("/discover", "Made for you", "sparkles"), to("/recap", "Your year", "clock"), to("/portrait", "Your portrait", "headphones"),
      { label: "", separator: true }, { label: "Not music", heading: true },
      to("/shelf/podcast", "Podcasts", "mic"), to("/shelf/audiobook", "Audiobooks", "book"), to("/shelf/esoteric", "Esoteric", "moon"),
      { label: "", separator: true },
    ]),
    to("/sound", "Sound", "waves"), to("/settings", isDesktop || visitor ? "Settings" : "Devices and settings", "settings"),
    ...(visitor ? [{ label: "Get the Festi app", icon: "download", onSelect: () => { location.href = GET_FESTI; } }] : []),
    ...(data?.feedback !== false ? [to("/suggest", "Suggest a feature", "bulb")] : []),
  ];
}

export function Top() {
  const { pathname } = useLocation(), navigate = useNavigate(), here = sectionOf(pathname), inside = !SECTIONS.some((s) => s.to === pathname);
  const active = useDownloads().data?.active ?? 0, visitor = useVisitor(), more = useMore();
  return (
    <header className="top">
      <Link className="topBrand" to="/" aria-label="Festi, back to Listen"><Icon name="logo" className="brandMark" /><span>Festi</span></Link>
      {inside && <button className="iconBtn topBack" type="button" aria-label="Go back" onClick={() => { const to = backFrom(pathname, history.state?.idx); if (to === -1) navigate(-1); else navigate(to); }}><Icon name="chev-left" /></button>}
      <nav className="topNav" aria-label="Main">
        {SECTIONS.map((s) => <Link key={s.to} to={s.to} aria-current={here === s.to ? (pathname === s.to ? "page" : "true") : undefined}>{s.label}</Link>)}
      </nav>
      <div className="topEnd">
        {visitor ? <AddSongs bare className="iconBtn" /> : active > 0 && (
          <Link className="activityBtn" to="/downloads" aria-label={`${plural(active, "download")} in progress`}><Icon name="download" /><span className="activityCount">{active}</span></Link>
        )}
        <button className="iconBtn topMore" type="button" aria-haspopup="menu" aria-label="More pages and settings" onClick={(e) => openMenu(more(), e.currentTarget)}><Icon name="more" /></button>
      </div>
    </header>
  );
}

export function Tray() {
  const here = sectionOf(useLocation().pathname);
  return (
    <nav className="tray" aria-label="Main">
      {SECTIONS.map((s) => (
        <Link key={s.to} to={s.to} aria-current={here === s.to ? "page" : undefined}>
          {s.to === "/festival" ? <span className="festTab" ref={alive}><FestRing /><Icon name={s.icon} /></span> : <Icon name={s.icon} />}{s.label}
        </Link>
      ))}
    </nav>
  );
}
