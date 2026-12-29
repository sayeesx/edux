import type { Metadata } from "next";
import { PhotosynthesisMasterFilm } from "@/components/overview/PhotosynthesisMasterFilm";

export const metadata: Metadata = {
  title: "Photosynthesis: The Brutal Machine · Chapter 11 Master Overview Film | EduX",
  description:
    "Interactive single-take NCERT Class XI Biology Chapter 11 overview film with WebGL GLSL solar shaders, Blender 3D specimens, Apache ECharts spectra, Canvas2D RuBisCO collision physics, and GSAP Pro choreography.",
};

export default function PhotosynthesisOverviewPage() {
  return <PhotosynthesisMasterFilm />;
}
