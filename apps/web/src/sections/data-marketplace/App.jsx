"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

const highlights = [
  {
    name: "Fractions & Decimals",
    badge: "½",
    quote: (
      <>
        3 interactive CBSE classes with visual fraction bars, Indian rupee decimals, and graded
        quick checks.
      </>
    ),
  },
  {
    name: "Geometry & 3D Lab",
    badge: "🧊",
    quote: (
      <>
        Rotate 3D cubes, cylinders, and spheres directly inside the video stage while mastering
        perimeter vs area.
      </>
    ),
  },
  {
    name: "Kerala SCERT മലയാളം",
    badge: "മ",
    quote: (
      <>
        Native Malayalam Maths &amp; Science courses voiced locally on your PC with Indic Tiny TTS.
      </>
    ),
  },
];

function CurriculumStories() {
  const [order, setOrder] = useState([0, 1, 2]);
  const [active, setActive] = useState(0);
  const refs = useRef([]);
  const busy = useRef(false);
  const timer = useRef();
  const orderRef = useRef(order);
  const alive = useRef(true);
  const rotateRef = useRef();

  function schedule() {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => rotateRef.current?.(orderRef.current[2]), 3000);
  }

  function rotate(id) {
    clearTimeout(timer.current);
    if (busy.current) return;
    const previous = orderRef.current;
    if (previous[0] === id) return;
    busy.current = true;
    const next = [id, ...previous.filter((v) => v !== id)];
    setActive(id);
    const animations = previous.map((v, index) => {
      const target = next.indexOf(v);
      const dx = (target - index) * 32;
      const node = refs.current[v];
      if (!node) return null;
      if (v !== id) {
        return node.animate([{ transform: "translateX(0)" }, { transform: `translateX(${dx}px)` }], {
          duration: 800,
          easing: "cubic-bezier(.87,0,.13,1)",
          fill: "forwards",
        });
      }
      node.style.zIndex = 0;
      setTimeout(() => {
        if (alive.current && node) node.style.zIndex = 4;
      }, 480);
      return node.animate(
        [
          { transform: "translateX(0) scale(1)", offset: 0 },
          { transform: `translateX(${dx * 0.06}px) scale(.8)`, offset: 0.25 },
          { transform: `translateX(${dx - 10.8}px) scale(.8)`, offset: 0.7 },
          { transform: `translateX(${dx}px) scale(1)`, offset: 1 },
        ],
        { duration: 800, easing: "cubic-bezier(.87,0,.13,1)", fill: "forwards" }
      );
    }).filter(Boolean);

    Promise.all(animations.map((a) => a.finished)).then(() => {
      if (!alive.current) return;
      orderRef.current = next;
      setOrder(next);
      requestAnimationFrame(() => {
        animations.forEach((a) => a.cancel());
        busy.current = false;
        schedule();
      });
    });
  }

  rotateRef.current = rotate;
  useEffect(() => {
    alive.current = true;
    schedule();
    return () => {
      alive.current = false;
      clearTimeout(timer.current);
    };
  }, []);

  return (
    <div className="stories">
      <div className="logos" aria-label="Curriculum highlights">
        {highlights.map((c, id) => (
          <button
            key={c.name}
            type="button"
            ref={(el) => {
              refs.current[id] = el;
            }}
            className={"logo " + (active === id ? "selected" : "")}
            style={{ left: order.indexOf(id) * 32, zIndex: 3 - order.indexOf(id) }}
            onClick={() => rotate(id)}
            aria-label={`Show ${c.name}`}
            aria-pressed={active === id}
          >
            <span style={{ fontWeight: 700, fontSize: 16, opacity: active === id ? 1 : 0.45 }}>
              {c.badge}
            </span>
          </button>
        ))}
      </div>
      <div className="quotes" aria-live="polite">
        {highlights.map((c, id) => (
          <p key={c.name} className={"quote " + (active === id ? "visible" : "")}>
            <strong>{c.name}</strong> {c.quote}
          </p>
        ))}
      </div>
    </div>
  );
}

export default function DataMarketplace() {
  return (
    <main>
      <section className="marketplace" aria-labelledby="marketplace-title">
        <div className="copy">
          <div className="intro">
            <div className="data-tag" aria-label="Courses">
              <i />
              <i />
              <i />
              <span>LEARN</span>
            </div>
            <h1 id="marketplace-title">
              Structured courses for <span>CBSE &amp; Kerala SCERT</span>
            </h1>
            <p className="description">
              Explore visual Mathematics &amp; Science courses designed for ages 8–12 in English
              and Malayalam. Tap any diagram to zoom in, switch examples to match your life, and
              build lasting conceptual clarity.
            </p>
          </div>
          <div className="bottom">
            <CurriculumStories />
            <div className="buttons">
              <Link className="button primary" href="/register">
                Start learning free{" "}
                <span className="arrow-track">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M4 12h15m-6-6 6 6-6 6" />
                  </svg>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M4 12h15m-6-6 6 6-6 6" />
                  </svg>
                </span>
              </Link>
              <Link className="button secondary" href="/courses">
                Browse all courses
              </Link>
            </div>
          </div>
        </div>
        <div className="visual">
          <video
            src="https://assets.21st.dev/42nd/studio/9e0be2107ed68475e9c965d588c0d4faf3b60c92920f771a70358cad5976817e/assets/data.webm"
            poster="https://assets.21st.dev/42nd/studio/9e0be2107ed68475e9c965d588c0d4faf3b60c92920f771a70358cad5976817e/assets/data-poster.avif"
            autoPlay
            muted
            playsInline
            loop
            preload="auto"
            aria-label="Animated blue magnifying glass enlarging colorful spheres on a track"
          />
        </div>
      </section>
    </main>
  );
}
