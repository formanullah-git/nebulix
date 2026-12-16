import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider, createHashHistory, createMemoryHistory, createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";
import "./styles.css";

// Hash history keeps the build portable (static hosts, sub-paths, previews).
// VITE_HISTORY=browser → clean URLs (needs SPA fallback); =memory → sandboxed embeds.
const mode = import.meta.env.VITE_HISTORY;
const history =
  mode === "browser" ? undefined : mode === "memory" ? createMemoryHistory({ initialEntries: ["/"] }) : createHashHistory();

const router = createRouter({ routeTree, history, defaultPreload: "intent" });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

// Offline support in production builds, when the app runs as its own page
// (not embedded in another site's frame) over HTTPS or localhost.
if (import.meta.env.PROD && "serviceWorker" in navigator && window.self === window.top && (location.protocol === "https:" || location.hostname === "localhost")) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {});
  });
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
