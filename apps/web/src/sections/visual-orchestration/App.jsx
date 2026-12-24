"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

const highlights = [
  {
    name: "Branching Stories",
    badge: "🔀",
    quote: (
      <>
        {" "}
        let every student pick Home, School, or Outdoors — rewriting the next slide&apos;s example
        table live.
      </>
    ),
  },
  {
    name: "Tap-to-Zoom",
    badge: "🔍",
    quote: (
      <>
        {" "}
        turns any part of a diagram into a live interactive detour without breaking the video
        timeline.
      </>
    ),
  },
  {
    name: "Exact Resume",
    badge: "⏱",
    quote: (
      <>
        {" "}
        persists every completed scene and quiz attempt to PostgreSQL so reloads resume cleanly.
      </>
    ),
  },
];

function Highlights() {
  const [order, setOrder] = useState([0, 1, 2]);
  const [moving, setMoving] = useState(null);
  const timer = useRef();
  const finish = useRef();

  function select(id) {
    clearTimeout(timer.current);
    if (moving !== null || id === order[0]) return;
    setMoving(id);
    finish.current = setTimeout(() => {
      setOrder([id, ...order.filter((x) => x !== id)]);
      setMoving(null);
    }, 800);
  }

  useEffect(() => {
    if (moving === null) timer.current = setTimeout(() => select(order[2]), 3000);
    return () => clearTimeout(timer.current);
  }, [order, moving]);

  useEffect(() => () => clearTimeout(finish.current), []);

  const next = moving === null ? order : [moving, ...order.filter((x) => x !== moving)];

  return (
    <div className="customers">
      <div className={`logos ${moving !== null ? "moving" : ""}`} aria-label="Cinema highlights">
        {highlights.map((c, id) => {
          const from = order.indexOf(id);
          const to = next.indexOf(id);
          return (
            <button
              key={id}
              type="button"
              aria-label={`Show ${c.name}`}
              aria-pressed={next[0] === id}
              onClick={() => select(id)}
              className={`logo ${moving === id ? "promoting" : ""}`}
              style={{
                left: from * 32,
                zIndex: moving === id ? 4 : 3 - from,
                "--dx": `${(to - from) * 32}px`,
                transform:
                  moving !== null && moving !== id
                    ? `translateX(${(to - from) * 32}px)`
                    : undefined,
              }}
            >
              <span style={{ fontSize: 17, opacity: next[0] === id ? 1 : 0.4 }}>{c.badge}</span>
            </button>
          );
        })}
      </div>
      <div className="quotes">
        {highlights.map((c, id) => (
          <p key={id} className={`quote ${next[0] === id ? "active" : ""}`}>
            <strong>{c.name}</strong>
            {c.quote}
          </p>
        ))}
      </div>
    </div>
  );
}

export default function VisualOrchestration() {
  return (
    <main>
      <section className="orchestration" aria-labelledby="orch-title">
        <div className="content">
          <div className="intro">
            <div className="pills" aria-label="Interactive Video">
              <i />
              <i />
              <span>CINEMA ENGINE</span>
              <i />
            </div>
            <h1 id="orch-title">
              HTML that plays like
              <br />
              <em>interactive video</em>
            </h1>
            <p className="description">
              One authoritative playback clock drives animated slides, word-synced captions, 3D
              models, branching everyday examples, and server-graded quick checks on one canvas.
            </p>
          </div>
          <div className="bottom">
            <Highlights />
            <div className="actions">
              <Link className="trial" href="/courses">
                Watch a live class{" "}
                <span className="arrow-window">
                  <span>
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                    >
                      <path d="M4 12h16m-6-6 6 6-6 6" />
                    </svg>
                  </span>
                  <span>
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                    >
                      <path d="M4 12h16m-6-6 6 6-6 6" />
                    </svg>
                  </span>
                </span>
              </Link>
              <Link className="explore" href="/teacher">
                Explore video editor
              </Link>
            </div>
          </div>
        </div>
        <div className="media">
          <video
            src="https://assets.21st.dev/42nd/studio/773be59b37a1bb06834532512c72059a0f26ac6aa231d7cb0de0c8e89a386282/assets/orchestration.webm"
            poster="https://assets.21st.dev/42nd/studio/773be59b37a1bb06834532512c72059a0f26ac6aa231d7cb0de0c8e89a386282/assets/orchestration-poster.avif"
            autoPlay
            loop
            muted
            playsInline
            preload="auto"
            aria-label="Animated green puzzle cube routing colorful balls through branching paths"
          />
        </div>
      </section>
    </main>
  );
}
