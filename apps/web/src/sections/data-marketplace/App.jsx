"use client";
import { Glyph } from "@/components/ui/EduxIcons";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

const highlights = [
  {
    name: "Fractions & Decimals",
    bi: "bi-pie-chart-fill",
    quote: (
      <>
        3 visual CBSE classes with interactive fraction bars, everyday rupee problems, and quick
        practice checks.
      </>
    ),
  },
  {
    name: "Geometry & 3D Shapes",
    bi: "bi-box-fill",
    quote: (
      <>
        Rotate 3D cubes, cylinders, and spheres directly inside each class while mastering
        perimeter and area.
      </>
    ),
  },
  {
    name: "Kerala SCERT",
    bi: "bi-translate",
    quote: (
      <>
        Structured Kerala State Maths &amp; Science courses spoken clearly with read-along captions.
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
    const animations = previous
      .map((v, index) => {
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
      })
      .filter(Boolean);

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
            <Glyph name={c.bi} className="inline-block h-4 w-4"
              style={{ fontSize: 18, color: "#1668ff", opacity: active === id ? 1 : 0.4 }}
             />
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
              Explore visual Mathematics &amp; Science courses crafted for ages 8–12 with clear
              voice narration. Tap any diagram to zoom in, switch examples to match your life, and
              learn at your own pace.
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
            ref={videoRef}
            poster="/images/landing/pillar-courses.jpg"
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            disablePictureInPicture
            aria-label="Animated 3D cobalt blue magnifying glass with sloshing sky-blue liquid mounted above a smoothly rotating cobalt X-turnstile pedestal"
          >
            <source src="/videos/landing/pillar-courses.webm" type="video/webm" />
            <source src="/videos/landing/pillar-courses.mp4" type="video/mp4" />
          </video>
        </div>
      </section>
    </main>
  );
}
