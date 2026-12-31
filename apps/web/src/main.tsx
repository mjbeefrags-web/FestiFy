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

reloadWhenReplaced();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Boundary fallback={(error) => <AppFailed error={error} />}>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter basename="/app">
          <App />
        </BrowserRouter>
      </QueryClientProvider>
    </Boundary>
  </StrictMode>,
);

registerServiceWorker();
