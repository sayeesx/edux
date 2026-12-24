"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";

const roles = [
  {
    name: "Students",
    badge: "🎒",
    text: "learn visually through interactive 2D/3D video classes, earn genuine achievements, and ask questions in English or Malayalam anytime.",
  },
  {
    name: "Teachers",
    badge: "👩‍🏫",
    text: "draft multi-scene lessons with AI, fine-tune interactive videos on a timeline, and track real classroom assessment progress.",
  },
  {
    name: "Parents",
    badge: "🏠",
    text: "review measured mastery evidence, configure daily limits and microphone permissions, and retain full DPDP data control.",
  },
];

const ease = "cubic-bezier(.87,0,.13,1)";

function RoleQuotes() {
  const [order, setOrder] = useState([0, 1, 2]);
  const [active, setActive] = useState(0);
  const nodes = useRef([]);
  const timer = useRef();
  const busy = useRef(false);
  const current = useRef(order);
  const rotateRef = useRef();

  function schedule() {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => rotateRef.current?.(current.current[2]), 3000);
  }

  function rotate(id) {
    if (busy.current || current.current[0] === id) return;
    clearTimeout(timer.current);
    busy.current = true;
    const previous = current.current;
    const next = [id, ...previous.filter((x) => x !== id)];
    setActive(id);
    const width = nodes.current[id]?.offsetWidth || 43;
    const stride = width - 11.2;
    const animations = previous
      .map((n, i) => {
        const dx = (next.indexOf(n) - i) * stride;
        const el = nodes.current[n];
        if (!el) return null;
        el.style.zIndex = n === id ? "0" : String(3 - next.indexOf(n));
        if (n !== id) {
          return el.animate(
            [{ transform: "translateX(0)" }, { transform: `translateX(${dx}px)` }],
            { duration: 800, easing: ease, fill: "forwards" }
          );
        }
        el.animate(
          [
            { scale: "1", offset: 0, easing: "cubic-bezier(.215,.61,.355,1)" },
            { scale: ".8", offset: 0.25 },
            { scale: ".8", offset: 0.7, easing: "cubic-bezier(.215,.61,.355,1)" },
            { scale: "1", offset: 1 },
          ],
          { duration: 800, fill: "forwards" }
        );
        const anim = el.animate(
          [
            { translate: "0px", offset: 0, easing: ease },
            {
              translate: `${dx - width * 0.25}px`,
              offset: 0.7,
              easing: "cubic-bezier(.215,.61,.355,1)",
            },
            { translate: `${dx}px`, offset: 1 },
          ],
          { duration: 800, fill: "forwards" }
        );
        setTimeout(() => {
          if (el) el.style.zIndex = "3";
        }, 480);
        return anim;
      })
      .filter(Boolean);

    setTimeout(() => {
      current.current = next;
      setOrder(next);
      animations.forEach((a) => a.cancel());
      nodes.current.forEach((el) => el?.getAnimations().forEach((a) => a.cancel()));
      next.forEach((n, i) => {
        if (nodes.current[n]) nodes.current[n].style.zIndex = String(3 - i);
      });
      busy.current = false;
      schedule();
    }, 800);
  }

  rotateRef.current = rotate;
  useEffect(() => {
    schedule();
    return () => clearTimeout(timer.current);
  }, []);

  return (
    <div className="call-out">
      <div className="company-logos" aria-label="EduX portals">
        {order.map((id, i) => (
          <button
            key={id}
            type="button"
            ref={(el) => {
              nodes.current[id] = el;
            }}
            onClick={() => {
              clearTimeout(timer.current);
              rotate(id);
            }}
            className={"company-logo " + (active === id ? "selected" : "")}
            style={{ zIndex: 3 - i }}
            aria-label={`Show ${roles[id].name}`}
            aria-pressed={active === id}
          >
            <span style={{ fontSize: 17, opacity: active === id ? 1 : 0.45 }}>
              {roles[id].badge}
            </span>
          </button>
        ))}
      </div>
      <div className="quotes" aria-live="polite">
        {roles.map((c, i) => (
          <div
            key={c.name}
            className={"quote " + (active === i ? "active" : "")}
            aria-hidden={active !== i}
          >
            <p>
              <strong>{c.name}</strong> {c.text}
            </p>
          </div>
        ))}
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
  const video = useRef(null);
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) v.play().catch(() => {});
      else v.pause();
    });
    observer.observe(v);
    return () => observer.disconnect();
  }, []);

  return (
    <div>
      <section className="section_home-reps" aria-label="Connected learning infrastructure">
        <div className="container">
          <div className="home-reps_content">
            <div className="home-reps_top">
              <div className="eyebrow">ONE CONNECTED LEARNING ENGINE</div>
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
                Visual courses, real-time bilingual voice tutoring, teacher authoring, and
                privacy-first parent oversight — all powered by one reliable relational engine.
              </p>
              <div className="customer">
                <RoleQuotes />
              </div>
            </div>
            <div className="home-reps_media">
              <video
                ref={video}
                src="https://assets.21st.dev/42nd/studio/89742c33c9649a93aa235ae4074d42ed46bc0cdcb6e8c358bc258f23c1ce425c/assets/reps.webm"
                poster="https://assets.21st.dev/42nd/studio/89742c33c9649a93aa235ae4074d42ed46bc0cdcb6e8c358bc258f23c1ce425c/assets/reps-poster.avif"
                autoPlay
                loop
                muted
                playsInline
                preload="auto"
                aria-label="Animated clay machines connecting curriculum, AI tutor, visual engine, and publishing"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
