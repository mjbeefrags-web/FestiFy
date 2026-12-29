/** Where the dream lives in the app: nothing at all, until somebody goes in. */
import { lazy, Suspense, useEffect, useState } from "react";
import { useLocation } from "react-router";
import { useWay } from "./open";
import { insideNow } from "./visit";

const Dream = lazy(() => import("./Dream"));

export function DreamLayer() {
  const visit = useWay((s) => s.visit), at = useLocation(), inside = insideNow(at.state, visit);
  const [up, setUp] = useState(false), [turn, setTurn] = useState(0);
  useEffect(() => { if (!inside) return; if (up) setTurn((n) => n + 1); else setUp(true); }, [inside]); // eslint-disable-line react-hooks/exhaustive-deps -- back in while still on the way out: start over
  return up || inside ? <Suspense fallback={null}><Dream key={turn} open={inside} onGone={() => setUp(false)} /></Suspense> : null;
}
