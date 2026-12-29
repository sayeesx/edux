"use client";
import { Glyph } from "@/components/ui/EduxIcons";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

const highlights = {
  studio: {
    name: "AI Lesson Studio",
    bi: "bi-stars",
    quote:
      "turns any CBSE or Kerala SCERT topic into structured visual lesson drafts with diagrams and practice checks — published only after teacher approval.",
  },
  admin: {
    name: "School Content Hub",
    bi: "bi-building-fill",
    quote:
      "lets educators organize courses, subjects, chapters, multi-scene lessons, and student classrooms in one calm workspace.",
  },
  parent: {
    name: "Parent Peace of Mind",
    bi: "bi-shield-check",
    quote:
      "gives parents daily time limits, microphone controls, genuine learning reports, and full privacy control over child accounts.",
  },
};

export default function PlayActivation() {
  const [order, setOrder] = useState(["studio", "admin", "parent"]);
  const selected = order[0];
  const videoRef = useRef(null);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    const ensurePlay = () => {
      vid.muted = true;
      vid.defaultMuted = true;
      vid.play?.().catch(() => {});
    };
    ensurePlay();
    vid.addEventListener("loadeddata", ensurePlay);
    vid.addEventListener("canplay", ensurePlay);
    return () => {
      vid.removeEventListener("loadeddata", ensurePlay);
      vid.removeEventListener("canplay", ensurePlay);
    };
  }, []);

  function select(id) {
    if (id !== selected) setOrder((old) => [id, ...old.filter((x) => x !== id)]);
  }

  return (
    <main>
      <section className="activation" aria-label="Teacher studio and publishing">
        <div className="copy">
          <div className="introduction">
            <div className="tag" aria-label="For Educators">
              <i />
              <i />
              <i />
              <span>EDUCATORS</span>
            </div>
            <h1>
              Create &amp; share lessons <em>as fast as you teach</em>
            </h1>
            <p className="description">
              Draft structured visual lessons with AI, customize every slide, add interactive
              check-ins to videos, and guide every student with clarity and safety.
            </p>
          </div>
          <div className="bottom">
            <div className="customer">
              <div className="logos" aria-label="Educator and family highlights">
                {Object.entries(highlights).map(([id, c]) => (
                  <button
                    key={id}
                    type="button"
                    className={"logo " + (id === selected ? "active" : "")}
                    style={{
                      transform: `translateX(${order.indexOf(id) * 32}px)`,
                      zIndex: 3 - order.indexOf(id),
                    }}
                    onClick={() => select(id)}
                    aria-label={`Read ${c.name}`}
                    aria-pressed={selected === id}
                  >
                    <Glyph name={c.bi} className="inline-block h-4 w-4"
                      style={{ fontSize: 18, color: "#cc089e", opacity: id === selected ? 1 : 0.4 }}
                     />
                  </button>
                ))}
              </div>
              <div className="quotes" aria-live="polite">
                {Object.entries(highlights).map(([id, c]) => (
                  <p
                    key={id}
                    className={"quote " + (id === selected ? "selected" : "")}
                    aria-hidden={id !== selected}
                  >
                    <strong>{c.name}</strong> {c.quote}
                  </p>
                ))}
              </div>
            </div>
            <div className="buttons">
              <Link className="button primary" href="/teacher">
                Open Teacher Studio{" "}
                <span className="arrow-track">
                  <svg viewBox="0 0 16 16">
                    <path d="M2 8h11M8 3l5 5-5 5" />
                  </svg>
                  <svg viewBox="0 0 16 16">
                    <path d="M2 8h11M8 3l5 5-5 5" />
                  </svg>
                </span>
              </Link>
              <Link className="button secondary" href="/parent">
                Parent Dashboard
              </Link>
            </div>
          </div>
        </div>
        <div className="visual">
          <div className="video-frame">
            <video
              ref={videoRef}
              poster="/images/landing/pillar-studio.jpg"
              autoPlay
              muted
              loop
              playsInline
              preload="auto"
              disablePictureInPicture
              aria-label="Animated glossy magenta 3D Ferris wheel on an A-frame stand with self-leveling hollow lesson-card gondolas rotating smoothly"
            >
              <source src="/videos/landing/pillar-studio.webm" type="video/webm" />
              <source src="/videos/landing/pillar-studio.mp4" type="video/mp4" />
            </video>
          </div>
        </div>
      </section>
    </main>
  );
}
