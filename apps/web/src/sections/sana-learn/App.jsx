"use client";

import Link from "next/link";

const features = [
  {
    title: "Teach",
    description: "Guided visual classes kids love",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
        <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
      </svg>
    ),
  },
  {
    title: "Learn",
    description: "A bilingual AI tutor anytime",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
        <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
        <line x1="12" x2="12" y1="19" y2="22" />
      </svg>
    ),
  },
  {
    title: "Create",
    description: "Teacher Studio & class tools",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 20h9" />
        <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
      </svg>
    ),
  },
  {
    title: "Measure",
    description: "Real progress for parents",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 3v18h18" />
        <path d="m19 9-5 5-4-4-3 3" />
      </svg>
    ),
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
              <span className="feature-icon-wrap" aria-hidden="true">
                {f.icon}
              </span>
              <strong>{f.title}</strong>
              <span>{f.description}</span>
            </div>
          ))}
        </div>

        <div className="compact-showcase-frame">
          <img
            className="compact-product-photo"
            src="/images/landing/edux-learn-showcase.jpg"
            alt="EduX Learn tablet displaying colorful fraction bars and water cycle visuals on school notebooks"
          />
          <Link className="compact-pill" href="/courses">
            CBSE &amp; Kerala SCERT · English &amp; മലയാളം →
          </Link>
        </div>
      </section>
    </div>
  );
}
