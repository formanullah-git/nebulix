import { HeadContent, Outlet, createRootRoute } from "@tanstack/react-router";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
    ],
  }),
  component: RootLayout,
  notFoundComponent: NotFound,
});

function RootLayout() {
  return (
    <>
      <HeadContent />
      <Outlet />
    </>
  );
}

function NotFound() {
  return (
    <div className="grid min-h-dvh place-items-center bg-void text-center text-star">
      <div>
        <p className="font-mono text-xs tracking-[0.3em] text-dim">404 · SIGNAL LOST</p>
        <h1 className="mt-3 font-display text-3xl">This region of space is uncharted.</h1>
        <a href="#/" className="mt-6 inline-block text-sm text-accent underline-offset-4 hover:underline">
          Return to the cosmos
        </a>
      </div>
    </div>
  );
}
