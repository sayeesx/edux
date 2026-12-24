"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";

const highlights = [
  {
    name: "Local Indic Voice",
    badge: "🎙",
    quote:
      "speaks natural Indian English and Malayalam directly from your PC via Indic Tiny TTS — with Female & Male voice modes.",
  },
  {
    name: "Safe Visual Actions",
    badge: "🎨",
    quote:
      "draws diagrams, highlights formulas, and rotates 3D models through server-validated JSON actions — never raw untrusted scripts.",
  },
  {
    name: "Patient Pedagogy",
    badge: "💡",
    quote:
      "asks one question at a time, checks reasoning, offers gentle hints before answers, and never invents syllabus facts.",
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
            <span style={{ fontSize: 17, opacity: active === id ? 1 : 0.45 }}>
              {highlights[id].badge}
            </span>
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
              Meet a personal tutor who <span>knows your exact scene</span>
            </h1>
            <p className="description">
              Tap Ask me at any moment during a class. Speak naturally, interrupt mid-sentence,
              watch the AI manipulate 2D diagrams and 3D models live, and resume right where you
              paused.
            </p>
          </div>
          <div className="bottom">
            <TutorStories />
            <div className="actions">
              <Link className="button primary" href="/ask">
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
              src="https://assets.21st.dev/42nd/studio/19792cc2cd502e8d44d7462dbb4a2332a548dbb03a8a31cba42387848b7139cd/assets/agents.webm"
              autoPlay
              loop
              muted
              playsInline
              aria-label="Animated retro clay robot with colorful eyes"
            />
          </div>
        </div>
      </section>
    </main>
  );
}
