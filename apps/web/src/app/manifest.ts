import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "EduX Interactive AI Learning Platform",
    short_name: "EduX",
    description:
      "Child-safe interactive AI teacher, 2D/3D learning canvas, and bilingual CBSE & Kerala State lessons.",
    start_url: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#FAF9F5",
    theme_color: "#0F766E",
    icons: [
      {
        src: "/icon.svg",
        sizes: "192x192 512x512",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
