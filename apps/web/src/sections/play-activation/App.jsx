"use client";

import { useState } from "react";
import Link from "next/link";

const highlights = {
  studio: {
    name: "AI Lesson Studio",
    badge: "✨",
    quote:
      "turns any CBSE or Kerala SCERT topic into structured multi-scene drafts with diagrams and answer keys — published only after teacher review.",
  },
  admin: {
    name: "Admin CMS",
    badge: "🛡",
    quote:
      "gives administrators role-gated control over courses, subjects, chapters, multi-scene lessons, users, audit logs, and voice testing.",
  },
  parent: {
    name: "Parent Controls",
    badge: "👨‍👩‍👧",
    quote:
      "provides verifiable DPDP parental consent, daily session limits, microphone toggles, real assessment evidence, and one-click data deletion.",
  },
};

export default function PlayActivation() {
  const [order, setOrder] = useState(["studio", "admin", "parent"]);
  const selected = order[0];

  function select(id) {
    if (id !== selected) setOrder((old) => [id, ...old.filter((x) => x !== id)]);
  }

  return (
    <main>
      <section className="activation" aria-label="Teacher studio and publishing">
        <div className="copy">
          <div className="introduction">
            <div className="tag" aria-label="Publishing">
              <i />
              <i />
              <i />
              <span>PUBLISHING</span>
            </div>
            <h1>
              Author &amp; publish lessons <em>as fast as you teach</em>
            </h1>
            <p className="description">
              Generate structured lesson drafts with AI, edit every scene visually, attach
              timestamped video hotspots, and manage every course with strict role-based security.
            </p>
          </div>
          <div className="bottom">
            <div className="customer">
              <div className="logos" aria-label="Platform governance highlights">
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
                    <span style={{ fontSize: 16, opacity: id === selected ? 1 : 0.45 }}>
                      {c.badge}
                    </span>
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
              src="https://assets.21st.dev/42nd/studio/6206812edc002133865e4097d4025b940fdd2b5600b11befc110921494510e88/assets/execution.webm"
              poster="https://assets.21st.dev/42nd/studio/6206812edc002133865e4097d4025b940fdd2b5600b11befc110921494510e88/assets/execution.avif"
              autoPlay
              muted
              loop
              playsInline
              preload="auto"
              aria-label="Pink clay wheel sorting interactive publishing blocks"
            />
          </div>
        </div>
      </section>
    </main>
  );
}
