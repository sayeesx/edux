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
            <i
              className={`bi ${roles[id].bi}`}
              style={{ fontSize: 18, color: "#008bad", opacity: active === id ? 1 : 0.4 }}
            />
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
              <video
                src="/videos/landing/pillar-connected.webm"
                poster="/images/landing/pillar-connected.jpg"
                autoPlay
                loop
                muted
                playsInline
                preload="auto"
                aria-label="Animated 3D studio diorama linking magnifying lens, AI tutor robot, kinetic puzzle cube, and spinning wheel"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
