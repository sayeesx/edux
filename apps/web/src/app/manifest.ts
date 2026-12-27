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
    theme_color: "#1f4332",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
