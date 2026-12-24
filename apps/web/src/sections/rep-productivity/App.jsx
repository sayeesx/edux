"use client";

import React, { useState } from "react";
import Link from "next/link";

const roles = [
  {
    name: "Students",
    bi: "bi-backpack2-fill",
    text: "learn visually through interactive 2D and 3D classes, earn real achievements, and ask questions in English or Malayalam anytime.",
  },
  {
    name: "Teachers",
    bi: "bi-mortarboard-fill",
    text: "draft visual lessons with AI, add interactive moments to class videos, and see which concepts students truly grasp.",
  },
  {
    name: "Parents",
    bi: "bi-house-heart-fill",
    text: "view honest progress reports, set daily study limits and microphone controls, and stay fully in charge of child privacy.",
  },
];

function RoleQuotes() {
  const [active, setActive] = useState(0);

  return (
    <div className="call-out">
      <div className="company-logos" aria-label="EduX portals">
        {roles.map((r, i) => (
          <button
            key={r.name}
            type="button"
            onClick={() => setActive(i)}
            className={"company-logo " + (active === i ? "selected" : "")}
            style={{ zIndex: active === i ? 3 : 2 - i }}
            aria-label={`Show ${r.name}`}
            aria-pressed={active === i}
          >
            <i
              className={`bi ${r.bi}`}
              style={{ fontSize: 18, color: "#008bad", opacity: active === i ? 1 : 0.45 }}
            />
          </button>
        ))}
      </div>
      <div className="quotes" aria-live="polite">
        <div className="quote active">
          <p>
            <strong>{roles[active].name}</strong> {roles[active].text}
          </p>
        </div>
      </div>
    </div>
  );
}

function Arrow() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M13 18L19 12L13 6M18.5 12H5" />
    </svg>
  );
}

export default function RepProductivity() {
  return (
    <div>
      <section className="section_home-reps" aria-label="Connected learning ecosystem">
        <div className="container">
          <div className="home-reps_content">
            <div className="home-reps_top">
              <div className="eyebrow">BUILT FOR THE WHOLE FAMILY</div>
              <h1>
                One platform uniting <span>students, teachers &amp; parents</span>
              </h1>
              <div className="action">
                <Link className="trial-link" href="/register">
                  <span className="link-text">Create free account</span>
                  <span className="arrow-clip">
                    <span>
                      <Arrow />
                    </span>
                    <span>
                      <Arrow />
                    </span>
                  </span>
                </Link>
              </div>
              <p className="description">
                Visual courses, friendly bilingual voice tutoring, teacher authoring, and
                privacy-first parent oversight — all working together in one place.
              </p>
              <div className="customer">
                <RoleQuotes />
              </div>
            </div>
            <div className="home-reps_media">
              <img
                src="/images/landing/pillar-connected.jpg"
                alt="3D studio diorama linking magnifying lens, AI tutor robot, carved puzzle cube, and spinning wheel"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
