/** What only the public web app shows: a way to add your own songs, and where to get the rest of Festi. */
import { useRef } from "react";
import { Link } from "react-router";
import { useSystem } from "../api/hooks";
import { addFiles } from "../lib/addFiles";
import { Icon } from "./Icon";
import { Empty } from "./ui";

/** Somebody who opened the public web app, rather than their own station. */
export const useVisitor = (): boolean => useSystem().data?.access === "guest";

export const GET_FESTI = "https://mjbeefrags-web.github.io/FestiFy/#download";

export function AddSongs({ className = "btn primary big", label = "Add your songs", bare = false }: { className?: string; label?: string; /** Only the picture. */ bare?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <button className={className} type="button" aria-label={bare ? label : undefined} title={bare ? label : undefined} onClick={() => input.current?.click()}><Icon name="plus" />{!bare && label}</button>
      <input ref={input} type="file" multiple hidden accept="audio/*,.mp3,.m4a,.aac,.flac,.ogg,.opus,.wav" aria-label={label}
        onChange={(e) => { const files = [...(e.target.files ?? [])]; e.target.value = ""; if (files.length) void addFiles(files); }} />
    </>
  );
}

/** In place of a page that needs a station of your own. */
export function NeedsFesti() {
  return (
    <div className="page" style={{ paddingTop: 40 }}>
      <Empty title="This part is in the Festi app" action={<a className="btn primary" href={GET_FESTI}>Get Festi</a>}>
        The app is free for Windows and Android. It finds whole songs, keeps them, and has everything the web app leaves out. <Link to="/">Go home</Link>
      </Empty>
    </div>
  );
}

export function VisitorSettings() {
  return (
    <section className="section">
      <h2>Your songs</h2>
      <p>The songs you add stay in this browser and play in full. They're never uploaded, so other devices can't see them. Clearing this site's data removes them, and some browsers do that by themselves after a few weeks without a visit.</p>
      <div className="festActions"><AddSongs /><a className="btn ghost big" href={GET_FESTI}>Get the Festi app</a></div>
    </section>
  );
}
