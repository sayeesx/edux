"use client";

import React, { useEffect, useRef, useState } from "react";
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
  const videoRef = useRef(null);
  const lastSourceRef = useRef(null);
  const [videoFailed, setVideoFailed] = useState(false);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    const ensurePlay = () => {
      vid.muted = true;
      vid.defaultMuted = true;
      vid.play?.().catch(() => {});
    };
    const onErr = () => setVideoFailed(true);
    const lastSrc = lastSourceRef.current;
    ensurePlay();
    vid.addEventListener("loadeddata", ensurePlay);
    vid.addEventListener("canplay", ensurePlay);
    lastSrc?.addEventListener("error", onErr);
    return () => {
      vid.removeEventListener("loadeddata", ensurePlay);
      vid.removeEventListener("canplay", ensurePlay);
      lastSrc?.removeEventListener("error", onErr);
    };
  }, []);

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
              {videoFailed ? (
                <img
                  src="/images/landing/pillar-connected.jpg"
                  alt="3D studio diorama linking magnifying lens, AI tutor robot, interactive lime cube, and rotating magenta Ferris wheel"
                />
              ) : (
                <video
                  ref={videoRef}
                  poster="/images/landing/pillar-connected.jpg"
                  autoPlay
                  muted
                  loop
                  playsInline
                  preload="auto"
                  disablePictureInPicture
                  aria-label="Animated 3D studio diorama uniting the cobalt magnifying glass turnstile, friendly AI tutor robot, electric-lime interactive cube, and magenta Ferris wheel along a glowing guide track"
                >
                  <source src="/videos/landing/pillar-connected.webm" type="video/webm" />
                  <source
                    ref={lastSourceRef}
                    src="/videos/landing/pillar-connected.mp4"
                    type="video/mp4"
                    onError={() => setVideoFailed(true)}
                  />
                </video>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
