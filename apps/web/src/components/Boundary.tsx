import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  children: ReactNode;
  /** What to show instead. Nothing by default: a decoration that fails just isn't there. */
  fallback?: ReactNode | ((error: Error, retry: () => void) => ReactNode);
  /** When this changes, try again (a new page, say). */
  resetKey?: unknown;
  onError?: (error: Error) => void;
}

/**
 * Keeps one part's failure to that part. Without a boundary React takes the whole app off the screen when
 * anything throws, which looks like the window going blank.
 */
export class Boundary extends Component<Props, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: unknown) {
    return { error: error instanceof Error ? error : new Error(String(error)) };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[festi] part of the app failed:", error.message, info.componentStack);
    this.props.onError?.(error);
  }

  componentDidUpdate(before: Props) {
    if (this.state.error && before.resetKey !== this.props.resetKey) this.setState({ error: null });
  }

  retry = () => this.setState({ error: null });

  render() {
    const { error } = this.state, { fallback = null, children } = this.props;
    if (!error) return children;
    return typeof fallback === "function" ? fallback(error, this.retry) : fallback;
  }
}

/** The last resort, around everything. It leans on nothing else in the app, since that is what just failed. */
export function AppFailed({ error }: { error: Error }) {
  return (
    <div className="gate" role="alert">
      <div className="gateCard">
        <h1>Festi hit a problem</h1>
        <p>Your music and playlists are safe. Reloading usually fixes it.</p>
        <button className="btn primary big" type="button" onClick={() => location.reload()}>Reload Festi</button>
        <details style={{ marginTop: 18 }}><summary>Details for a bug report</summary>
          <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", userSelect: "text" }}>{error.stack ?? error.message}</pre>
        </details>
      </div>
    </div>
  );
}

/** One page failed; the sidebar and the player are still there. */
export function PageFailed({ error, retry }: { error: Error; retry: () => void }) {
  return (
    <div className="page" role="alert">
      <h1 className="display">This page didn't open</h1>
      <p>{error.message}</p>
      <button className="btn primary" type="button" onClick={retry}>Try again</button>
    </div>
  );
}
