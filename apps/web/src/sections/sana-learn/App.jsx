"use client";
import { Glyph } from "@/components/ui/EduxIcons";

import Link from "next/link";

const features = [
  {
    title: "Teach",
    description: "Guided visual classes kids love",
    bi: "bi-book-half",
    tint: "rgba(16, 185, 129, 0.22)",
    color: "#035d44",
  },
  {
    title: "Learn",
    description: "A friendly AI tutor anytime",
    bi: "bi-mic-fill",
    tint: "rgba(14, 165, 233, 0.22)",
    color: "#0369a1",
  },
  {
    title: "Create",
    description: "Teacher Studio & class tools",
    bi: "bi-pencil-square",
    tint: "rgba(245, 158, 11, 0.24)",
    color: "#b45309",
  },
  {
    title: "Measure",
    description: "Real progress for parents",
    bi: "bi-graph-up-arrow",
    tint: "rgba(139, 92, 246, 0.20)",
    color: "#6d28d9",
  },
];

export default function SanaLearn() {
  return (
    <div>
      <section className="learn-section" aria-labelledby="edux-learn-title">
        <div className="intro">
          <h1 id="edux-learn-title">EduX Learn</h1>
          <p>
            The best of an AI teacher, interactive visual classroom, 3D discovery lab, and personal
            tutor in one child-safe learning platform.
          </p>
          <Link className="button explore" href="/courses">
            Explore Courses
          </Link>
        </div>

        <div className="features">
          {features.map((f) => (
            <div className="feature" key={f.title}>
              <span
                className="feature-icon-wrap"
                style={{ "--icon-tint": f.tint, color: f.color }}
                aria-hidden="true"
              >
                <Glyph name={f.bi} className="inline-block h-4 w-4" style={{ fontSize: 21 }}  />
              </span>
              <strong>{f.title}</strong>
              <span>{f.description}</span>
            </div>
          ))}
        </div>

        <div className="compact-showcase-frame">
          <img
            className="compact-product-photo"
            src="/images/landing/edux-learn-dashboard.jpg"
            alt="Polished EduX Learn course dashboard displaying interactive Fractions, 3D Geometry Solids, Water Cycle, and AI Tutor course cards"
          />
          <Link className="compact-pill" href="/courses">
            CBSE &amp; Kerala SCERT · Interactive 2D &amp; 3D <Glyph name="bi-arrow-right" className="inline-block h-4 w-4"  />
          </Link>
        </div>
      </section>
    </div>
  );
}
