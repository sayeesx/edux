"use client";

import React from "react";
import dynamic from "next/dynamic";
import { EduxLoader } from "@/components/ui/EduxLoader";

import "@/sections/hero-and-navigation/style.css";
import "@/sections/customer-proof/style.css";
import "@/sections/sana-learn/style.css";
import "@/sections/build-prompt/style.css";
import "@/sections/data-marketplace/style.css";
import "@/sections/business-agents/style.css";
import "@/sections/visual-orchestration/style.css";
import "@/sections/play-activation/style.css";
import "@/sections/rep-productivity/style.css";
import "@/sections/spotify-testimonial/style.css";
import "@/sections/gtm-learning-and-resources/style.css";
import "@/sections/footer/style.css";

import SanaLearn from "@/sections/sana-learn/App.jsx";
import PlayActivation from "@/sections/play-activation/App.jsx";
import SpotifyTestimonial from "@/sections/spotify-testimonial/App.jsx";
import Footer from "@/sections/footer/App.jsx";

const HeroAndNavigation = dynamic(() => import("@/sections/hero-and-navigation/App.jsx"), {
  ssr: false,
  loading: () => (
    <div
      style={{
        height: 832,
        background: "#035d44",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <EduxLoader size={72} tone="light" label="Loading EduX" />
    </div>
  ),
});
const CustomerProof = dynamic(() => import("@/sections/customer-proof/App.jsx"), {
  ssr: false,
  loading: () => <div style={{ height: 508, background: "#fff" }} />,
});
const BuildPrompt = dynamic(() => import("@/sections/build-prompt/App.jsx"), {
  ssr: false,
  loading: () => <div style={{ height: 420, background: "#fff" }} />,
});
const DataMarketplace = dynamic(() => import("@/sections/data-marketplace/App.jsx"), {
  ssr: false,
  loading: () => <div style={{ height: 768, background: "#fff" }} />,
});
const BusinessAgents = dynamic(() => import("@/sections/business-agents/App.jsx"), {
  ssr: false,
  loading: () => <div style={{ height: 720, background: "#fff" }} />,
});
const VisualOrchestration = dynamic(() => import("@/sections/visual-orchestration/App.jsx"), {
  ssr: false,
  loading: () => <div style={{ height: 720, background: "#fff" }} />,
});
const RepProductivity = dynamic(() => import("@/sections/rep-productivity/App.jsx"), {
  ssr: false,
  loading: () => <div style={{ height: 680, background: "#fff" }} />,
});
const GtmLearningAndResources = dynamic(
  () => import("@/sections/gtm-learning-and-resources/App.jsx"),
  {
    ssr: false,
    loading: () => <div style={{ height: 760, background: "#fff" }} />,
  }
);

export default function HomePage() {
  return (
    <div className="w-full overflow-x-clip bg-white">
      <div className="hero-and-navigation-root">
        <HeroAndNavigation />
      </div>
      <div className="customer-proof-root">
        <CustomerProof />
      </div>
      <div className="sana-learn-root">
        <SanaLearn />
      </div>
      <div className="build-prompt-root">
        <BuildPrompt />
      </div>
      <div className="data-marketplace-root">
        <DataMarketplace />
      </div>
      <div className="business-agents-root">
        <BusinessAgents />
      </div>
      <div className="visual-orchestration-root">
        <VisualOrchestration />
      </div>
      <div className="play-activation-root">
        <PlayActivation />
      </div>
      <div className="rep-productivity-root">
        <RepProductivity />
      </div>
      <div className="spotify-testimonial-root">
        <SpotifyTestimonial />
      </div>
      <div className="gtm-learning-and-resources-root">
        <GtmLearningAndResources />
      </div>
      <div className="footer-root">
        <Footer />
      </div>
    </div>
  );
}
