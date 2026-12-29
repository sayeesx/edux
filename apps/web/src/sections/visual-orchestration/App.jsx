"use client";
import { Glyph } from "@/components/ui/EduxIcons";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

const highlights = [
  {
    name: "Everyday Examples",
    bi: "bi-shuffle",
    quote: (
      <>
        {" "}
        let every student pick Home, School, or Outdoors — tailoring the class to stories they
        recognize immediately.
      </>
    ),
  },
  {
    name: "Tap to Zoom In",
    bi: "bi-zoom-in",
    quote: (
      <>
        {" "}
        turns any diagram part into a closer guided explanation without losing your place in the
        lesson.
      </>
    ),
  },
  {
    name: "Instant Resume",
    bi: "bi-clock-history",
    quote: (
      <>
        {" "}
        remembers every completed step and quiz answer so children pick up right where they left
        off.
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
      <div className={`logos ${moving !== null ? "moving" : ""}`} aria-label="Interactive class highlights">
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
              <Glyph name={c.bi} className="inline-block h-4 w-4"
                style={{ fontSize: 18, color: "#638a00", opacity: next[0] === id ? 1 : 0.4 }}
               />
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

  return (
    <main>
      <section className="orchestration" aria-labelledby="orch-title">
        <div className="content">
          <div className="intro">
            <div className="pills" aria-label="Interactive Classes">
              <i />
              <i />
              <span>INTERACTIVE</span>
              <i />
            </div>
            <h1 id="orch-title">
              Lessons that come alive
              <br />
              <em>as you tap</em>
            </h1>
            <p className="description">
              Clear voice narration, read-along captions, clickable diagrams, 3D models, and quick
              check-in questions — all flowing together inside one calm classroom.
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
                Explore Teacher Studio
              </Link>
            </div>
          </div>
        </div>
        <div className="media">
          <video
            ref={videoRef}
            poster="/images/landing/pillar-interactive.jpg"
            autoPlay
            loop
            muted
            playsInline
            preload="auto"
            disablePictureInPicture
            aria-label="Animated glossy electric-lime 3D interactive cube on a chrome gimbal with a pressing top plus button, pulsing curved grooves, tactile shape buttons, and popping triangle, circle, and square floor tiles"
          >
            <source src="/videos/landing/pillar-interactive.webm" type="video/webm" />
            <source src="/videos/landing/pillar-interactive.mp4" type="video/mp4" />
          </video>
        </div>
      </section>
    </main>
  );
}
