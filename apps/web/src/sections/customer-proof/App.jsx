"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import cards from "./cards.json";

const cols = [
  139.765625, 96.234375, 193.65625, 91.765625, 157.234375, 136, 166.0625,
  132.4375, 76.3125, 76.3125, 160.796875, 160.796875, 160.796875, 160.796875,
  160.796875,
];
const pos = cols.map((_, i) => 12 + cols.slice(0, i).reduce((a, b) => a + b + 12, 0));

function Arrow() {
  return (
    <span className="arrow">
      {[0, 1].map((i) => (
        <svg key={i} viewBox="0 0 24 24">
          <path d="M17.5 15V6.5H9M17 7L6.5 17.5" />
        </svg>
      ))}
    </span>
  );
}

export default function CustomerProof() {
  const rail = useRef(null);
  const m = useRef({
    x: -300,
    scale: 1,
    target: 1,
    from: 1,
    t: 0,
    drag: false,
    v: 0,
    last: 0,
    px: 0,
    moved: 0,
  });

  useEffect(() => {
    let raf;
    let last = performance.now();
    const frame = (now) => {
      const s = m.current;
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (s.t < 0.6) {
        s.t = Math.min(0.6, s.t + dt);
        s.scale = s.from + (s.target - s.from) * (1 - Math.pow(1 - s.t / 0.6, 3));
      }
      if (!s.drag) {
        s.x += (-24 * s.scale + s.v) * dt;
        s.v *= Math.exp(-5 * dt);
      }
      s.x = (((s.x % 2250) + 2250) % 2250) - 2250;
      if (rail.current) rail.current.style.transform = `translate3d(${s.x}px,0,0)`;
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  const speed = (value) => {
    const s = m.current;
    s.from = s.scale;
    s.target = value;
    s.t = 0;
  };

  const move = (e) => {
    const s = m.current;
    if (s.drag) {
      const now = performance.now();
      const dx = e.clientX - s.px;
      s.x += dx;
      s.v = dx / Math.max(0.008, (now - s.last) / 1000);
      s.last = now;
      s.px = e.clientX;
      s.moved += Math.abs(dx);
    }
  };

  const release = (e) => {
    if (!m.current.drag) return;
    m.current.drag = false;
    e.currentTarget.releasePointerCapture(e.pointerId);
    if (m.current.moved < 5) {
      document.elementFromPoint(e.clientX, e.clientY)?.closest("a")?.click();
    }
  };

  return (
    <div>
      <section className="customer-proof">
        <div className="backdrop">
          <video
            src="https://assets.21st.dev/42nd/studio/c7d6a88fba6a2607f4dd0d59444aff41f5efe8618510ce40d022a081a5d0f12c/assets/hero.mp4"
            autoPlay
            loop
            muted
            playsInline
          />
          <div className="backdrop-fade" />
        </div>
        <div className="proof-panel">
          <div className="intro">
            Built for curious students across CBSE &amp; Kerala SCERT.
            <br className="desktop-break" /> Explore our{" "}
            <Link href="/courses">interactive courses</Link> or meet your{" "}
            <Link href="/ask">AI tutor</Link>.
          </div>
          <div
            className="wall"
            onPointerEnter={() => speed(0)}
            onPointerLeave={() => speed(1)}
            onPointerMove={move}
            onPointerDown={(e) => {
              if (e.button !== 0) return;
              const s = m.current;
              s.drag = true;
              s.px = e.clientX;
              s.last = performance.now();
              s.moved = 0;
              s.v = 0;
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerUp={release}
            onPointerCancel={release}
            onClickCapture={(e) => {
              if (m.current.moved > 5) {
                e.preventDefault();
                e.stopPropagation();
              }
            }}
          >
            <div className="rail" ref={rail}>
              {[0, 1, 2].map((copy) => (
                <div className="tile-set" key={copy} style={{ left: copy * 2250 }}>
                  {cards.map((c, i) => {
                    const col = c.col - 1;
                    const row = c.row;
                    const width =
                      cols.slice(col, col + c.span).reduce((a, b) => a + b, 0) +
                      (c.span - 1) * 12;
                    return (
                      <article
                        key={i}
                        className={`card ${c.type} card-${i}`}
                        data-card={i}
                        style={{
                          left: pos[col],
                          top: (row - 1) * 92,
                          width,
                          height: c.tall === 2 ? 172 : 80,
                        }}
                      >
                        <div className="edux-badge-pill">
                          <span
                            className="edux-badge-dot"
                            style={{ backgroundColor: c.color }}
                          />
                          <span>{c.brand}</span>
                        </div>
                        {c.quote && (
                          <div className="quote">
                            {c.headline && (
                              <div className="inbound">
                                {c.headline}
                                <small>{c.sub}</small>
                              </div>
                            )}
                            <p>{c.quote}</p>
                          </div>
                        )}
                        {c.stat && (
                          <div className="stat">
                            <strong>{c.stat}</strong>
                            <small>{c.label}</small>
                          </div>
                        )}
                        {c.href && (
                          <Link
                            className="card-link"
                            href={c.href}
                            aria-label={`Explore ${c.brand}`}
                            draggable={false}
                          />
                        )}
                        {c.href && <Arrow />}
                      </article>
                    );
                  })}
                </div>
              ))}
            </div>
            <div className="fade left" />
            <div className="fade right" />
          </div>
        </div>
      </section>
    </div>
  );
}
