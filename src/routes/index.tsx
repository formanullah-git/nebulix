import { createFileRoute } from "@tanstack/react-router";
import { CosmosShell } from "@/components/layout/CosmosShell";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Nebulix — A universe, rendered in real time" },
      {
        name: "description",
        content:
          "Cinematic, photorealistic, interactive exploration of the observable universe.",
      },
      { property: "og:title", content: "Nebulix — Cosmos 3D Explorer" },
      {
        property: "og:description",
        content:
          "Cinematic, photorealistic, interactive exploration of the observable universe.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

function Home() {
  return <CosmosShell />;
}
