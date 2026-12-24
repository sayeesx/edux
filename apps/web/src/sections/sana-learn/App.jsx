"use client";

import Link from "next/link";

const features = [
  [
    "Teach",
    "Interactive HTML-as-video lessons",
    "https://assets.21st.dev/42nd/studio/d06bf7ef6c79ccefb3d0126441ce3f9e1d6a363f98776cc2c068a01b05ca4420/icon-0.svg",
  ],
  [
    "Learn",
    "A bilingual AI tutor at your fingertips",
    "https://assets.21st.dev/42nd/studio/d06bf7ef6c79ccefb3d0126441ce3f9e1d6a363f98776cc2c068a01b05ca4420/icon-1.svg",
  ],
  [
    "Author",
    "AI Teacher Studio & Admin CMS",
    "https://assets.21st.dev/42nd/studio/d06bf7ef6c79ccefb3d0126441ce3f9e1d6a363f98776cc2c068a01b05ca4420/icon-2.svg",
  ],
  [
    "Measure",
    "Genuine mastery evidence for parents",
    "https://assets.21st.dev/42nd/studio/d06bf7ef6c79ccefb3d0126441ce3f9e1d6a363f98776cc2c068a01b05ca4420/icon-3.svg",
  ],
];

const promos = [
  "https://assets.21st.dev/42nd/studio/d06bf7ef6c79ccefb3d0126441ce3f9e1d6a363f98776cc2c068a01b05ca4420/promo-0.webp",
  "https://assets.21st.dev/42nd/studio/d06bf7ef6c79ccefb3d0126441ce3f9e1d6a363f98776cc2c068a01b05ca4420/promo-1.webp",
  "https://assets.21st.dev/42nd/studio/d06bf7ef6c79ccefb3d0126441ce3f9e1d6a363f98776cc2c068a01b05ca4420/promo-2.webp",
  "https://assets.21st.dev/42nd/studio/d06bf7ef6c79ccefb3d0126441ce3f9e1d6a363f98776cc2c068a01b05ca4420/promo-3.webp",
  "https://assets.21st.dev/42nd/studio/d06bf7ef6c79ccefb3d0126441ce3f9e1d6a363f98776cc2c068a01b05ca4420/promo-4.webp",
  "https://assets.21st.dev/42nd/studio/d06bf7ef6c79ccefb3d0126441ce3f9e1d6a363f98776cc2c068a01b05ca4420/promo-5.webp",
];

export default function SanaLearn() {
  return (
    <div>
      <section className="learn-section" aria-labelledby="edux-learn-title">
        <div className="intro">
          <h1 id="edux-learn-title">EduX Learn</h1>
          <p>
            The best of an AI teacher, interactive video classroom, 3D simulation lab, and adaptive
            tutor in one child-safe learning platform.
          </p>
          <Link className="button explore" href="/courses">
            Explore
          </Link>
        </div>
        <div className="features">
          {features.map(([title, description, icon]) => (
            <div className="feature" key={title}>
              <img src={icon} width="20" height="20" alt="" />
              <strong>{title}</strong>
              <span>{description}</span>
            </div>
          ))}
        </div>
        <img
          className="product-photo"
          src="https://assets.21st.dev/42nd/studio/d06bf7ef6c79ccefb3d0126441ce3f9e1d6a363f98776cc2c068a01b05ca4420/sana-learn.webp"
          width="4400"
          height="3712"
          alt="EduX interactive learning platform showcase"
        />
        <Link className="workday" href="/courses">
          CBSE &amp; Kerala SCERT · English &amp; മലയാളം
        </Link>
        <Link className="release" href="/courses" aria-label="See live Maths and Science courses">
          <div className="release-images">
            {promos.map((src, i) => (
              <img key={i} className={`release-icon icon-${i}`} src={src} alt="" />
            ))}
          </div>
          <span className="button">See what&apos;s live in EduX Learn</span>
        </Link>
      </section>
    </div>
  );
}
