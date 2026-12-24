"use client";

import Link from "next/link";

const features = [
  { title: "Teach", description: "Guided visual classes kids love", bi: "bi-book-half" },
  { title: "Learn", description: "A bilingual AI tutor anytime", bi: "bi-mic-fill" },
  { title: "Create", description: "Teacher Studio & class tools", bi: "bi-pencil-square" },
  { title: "Measure", description: "Real progress for parents", bi: "bi-graph-up-arrow" },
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
                <i className={`bi ${f.bi}`} style={{ fontSize: 17 }} />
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
            CBSE &amp; Kerala SCERT · English &amp; മലയാളം <i className="bi bi-arrow-right" />
          </Link>
        </div>
      </section>
    </div>
  );
}
