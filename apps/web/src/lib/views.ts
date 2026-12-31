/** Which full-screen view to show. Kept apart from the component so it can be tested without a browser. */
export type View = "festival" | "art" | "lyrics" | "visualizer";
export const VIEWS: View[] = ["festival", "art", "lyrics", "visualizer"];
const DRAWN: readonly View[] = ["festival", "visualizer"];

/** Does this view need 3D graphics? */
export const needs3D = (view: View): boolean => DRAWN.includes(view);

/** The view this computer can really show: without 3D, the festival and the visualiser become the cover. */
export const shownView = (wanted: View, can3D: boolean): View => (!can3D && needs3D(wanted) ? "art" : wanted);
