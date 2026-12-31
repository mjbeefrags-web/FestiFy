import { QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { queryClient } from "./api/hooks";
import { App } from "./App";
import { AppFailed, Boundary } from "./components/Boundary";
import { registerServiceWorker } from "./lib/offline";
import { reloadWhenReplaced } from "./lib/pages";
import "./styles/fonts.css";
import "./styles/app.css";
import "./styles/extra.css";
import "./styles/alive.css";
import "./styles/features.css";
import "./styles/festival.css";
import "./styles/festi.css";
import "./styles/glass.css";
import "./styles/dream.css";
import "./styles/room.css";

// A plain website has no file at /app/library: its 404 page sends people here with where they were going.
const going = new URLSearchParams(location.search).get("at");
if (__FESTI_ALONE__ && going?.startsWith("/")) history.replaceState(null, "", import.meta.env.BASE_URL.replace(/\/$/, "") + going);

reloadWhenReplaced();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Boundary fallback={(error) => <AppFailed error={error} />}>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <App />
        </BrowserRouter>
      </QueryClientProvider>
    </Boundary>
  </StrictMode>,
);

registerServiceWorker();
