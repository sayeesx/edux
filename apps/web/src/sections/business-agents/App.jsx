"use client";
import { Glyph } from "@/components/ui/EduxIcons";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";

const highlights = [
  {
    name: "Natural Voice Teacher",
    bi: "bi-mic-fill",
    quote:
      "speaks clear Indian English with warm Female and Male teacher voices.",
  },
  {
    name: "Live Visual Board",
    bi: "bi-easel2-fill",
    quote:
      "sketches diagrams, writes step-by-step formulas, and rotates 3D models right alongside every explanation.",
  },
  {
    name: "Patient Teacher",
    bi: "bi-lightbulb-fill",
    quote:
      "asks one question at a time, spots misunderstandings early, and gives helpful hints before revealing answers.",
  },
];

function TutorStories() {
  const [order, setOrder] = useState([0, 1, 2]);
  const [active, setActive] = useState(0);
  const nodes = useRef({});
  const busy = useRef(false);
  const timer = useRef(null);
  const alive = useRef(true);
  const orderRef = useRef(order);
  const select = useRef(null);

  select.current = (id) => {
    if (busy.current || id === orderRef.current[0]) return;
    clearTimeout(timer.current);
    busy.current = true;
    const old = orderRef.current;
    const next = [id, ...old.filter((n) => n !== id)];
    setActive(id);
    const ease = "cubic-bezier(.87,0,.13,1)";
    const animations = old
      .map((n, i) => {
        const dx = (next.indexOf(n) - i) * 32;
        const node = nodes.current[n];
        if (!node) return null;
        if (n === id) {
          node.style.zIndex = "0";
          setTimeout(() => {
            if (alive.current && node) node.style.zIndex = "4";
          }, 480);
          return node.animate(
            [
              { transform: "translateX(0) scale(1)", offset: 0, easing: "ease-out" },
              { transform: `translateX(${dx * 0.2}px) scale(.8)`, offset: 0.25, easing: ease },
              { transform: `translateX(${dx - 10.8}px) scale(.8)`, offset: 0.7, easing: "ease-out" },
              { transform: `translateX(${dx}px) scale(1)`, offset: 1 },
            ],
            { duration: 800, fill: "forwards" }
          );
        }
        return node.animate(
          [{ transform: "translateX(0)" }, { transform: `translateX(${dx}px)` }],
          { duration: 800, easing: ease, fill: "forwards" }
        );
      })
      .filter(Boolean);

    Promise.all(animations.map((a) => a.finished)).then(() => {
      if (!alive.current) return;
      orderRef.current = next;
      setOrder(next);
      requestAnimationFrame(() => {
        animations.forEach((a) => a.cancel());
        busy.current = false;
        timer.current = setTimeout(() => select.current?.(orderRef.current.at(-1)), 3000);
      });
    });
  };

  useEffect(() => {
    alive.current = true;
    timer.current = setTimeout(() => select.current?.(orderRef.current.at(-1)), 3000);
    return () => {
      alive.current = false;
      clearTimeout(timer.current);
    };
  }, []);

  return (
    <div className="stories">
      <div className="logos" aria-label="AI Tutor highlights">
        {order.map((id, i) => (
          <button
            key={id}
            type="button"
            ref={(el) => {
              nodes.current[id] = el;
            }}
            style={{ zIndex: 3 - i }}
            className={"logo " + (active === id ? "selected" : "")}
            onClick={() => select.current?.(id)}
            aria-label={`Show ${highlights[id].name}`}
            aria-pressed={active === id}
          >
            <Glyph name={highlights[id].bi} className="inline-block h-4 w-4"
              style={{ fontSize: 18, color: "#b53d0a", opacity: active === id ? 1 : 0.4 }}
             />
          </button>
        ))}
      </div>
      <div className="quotes" aria-live="polite">
        {highlights.map((c, i) => (
          <p
            key={c.name}
            className={"quote " + (active === i ? "active" : "")}
            aria-hidden={active !== i}
          >
            <strong>{c.name}</strong> {c.quote}
          </p>
        ))}
      </div>
    </div>
  );
}

export default function BusinessAgents() {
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
      <section className="business-agents" aria-labelledby="agents-title">
        <div className="copy-panel">
          <div className="intro">
            <div className="tag" aria-label="AI Tutor">
              <i />
              <i />
              <i />
              <span>AI TUTOR</span>
            </div>
            <h1 id="agents-title">
              Meet a personal tutor who <span>knows your lesson</span>
            </h1>
            <p className="description">
              Tap Ask me at any moment during a class. Speak naturally, interrupt mid-sentence,
              watch visual explanations come alive on the board, and resume right where you paused.
            </p>
          </div>
          <div className="bottom">
            <TutorStories />
            <div className="actions">
              <Link className="button primary" href="/courses">
                Try Ask AI Tutor{" "}
                <span className="arrow-track">
                  <svg viewBox="0 0 24 24">
                    <path d="M4 12h16M13 5l7 7-7 7" />
                  </svg>
                  <svg viewBox="0 0 24 24">
                    <path d="M4 12h16M13 5l7 7-7 7" />
                  </svg>
                </span>
              </Link>
              <Link className="button secondary" href="/student">
                Student Dashboard
              </Link>
            </div>
          </div>
        </div>
        <div className="visual-panel">
          <div className="robot">
            <video
              ref={videoRef}
              src="/videos/landing/pillar-tutor.webm"
              poster="/images/landing/pillar-tutor.jpg"
              autoPlay
              loop
              muted
              playsInline
              preload="auto"
              disablePictureInPicture
              aria-label="Animated glossy 3D AI tutor robot with glowing color-changing eyes and rolling spheres"
            />
          </div>
        </div>
      </section>
    </main>
  );
}
