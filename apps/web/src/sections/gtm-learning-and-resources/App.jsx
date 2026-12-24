"use client";

import { useRef } from "react";
import Link from "next/link";

function ResourceLink({ children }) {
  return (
    <span className="resource-link">
      <span className="link-text">
        {children}
        <span className="underline">
          <i />
        </span>
      </span>
      <span className="arrows">
        {[0, 1].map((i) => (
          <svg
            key={i}
            className={"arrow arrow-" + i}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M13 18L19 12L13 6M18.5 12L5 12" />
          </svg>
        ))}
      </span>
    </span>
  );
}

function Card({ className = "", href, style, children }) {
  const ref = useRef(null);
  const animations = useRef(new Map());

  function tween(el, to, duration, done) {
    if (!el) return;
    const old = animations.current.get(el);
    const from = getComputedStyle(el).transform;
    old?.cancel();
    el.style.transform = from;
    const a = el.animate([{ transform: from }, { transform: to }], {
      duration,
      easing: "cubic-bezier(.625,.05,0,1)",
      fill: "forwards",
    });
    animations.current.set(el, a);
    a.onfinish = () => {
      el.style.transform = to;
      a.cancel();
      done?.();
    };
  }

  function enter() {
    const e = ref.current;
    if (!e) return;
    tween(e.querySelector(".underline i"), "translateX(0%)", 600);
    tween(e.querySelector(".arrow-0"), "translateX(100%)", 400);
    tween(e.querySelector(".arrow-1"), "translateX(0%)", 400);
  }

  function leave() {
    const e = ref.current;
    if (!e) return;
    tween(e.querySelector(".underline i"), "translateX(100%)", 450, () => {
      const u = e.querySelector(".underline i");
      if (u) u.style.transform = "translateX(-100%)";
    });
    tween(e.querySelector(".arrow-0"), "translateX(0%)", 400);
    tween(e.querySelector(".arrow-1"), "translateX(-100%)", 400);
  }

  return (
    <Link
      ref={ref}
      className={"card " + className}
      href={href}
      style={style}
      onMouseEnter={enter}
      onMouseLeave={leave}
      onFocus={enter}
      onBlur={leave}
    >
      {children}
    </Link>
  );
}

function Label({ children = "Course" }) {
  return <span className="eyebrow">{children}</span>;
}

export default function GtmLearningAndResources() {
  return (
    <div>
      <section className="resources" aria-labelledby="resources-title">
        <div className="container">
          <h2 id="resources-title">
            Start exploring
            <br />
            interactive courses
          </h2>
          <div className="resource-grid">
            <Card className="claude" href="/courses">
              <div className="feature-image">
                <img
                  src="https://assets.21st.dev/42nd/studio/587eb46dd7563c3f35354535d5f6c995e6aa3d7b221050e769622219bbce8ca1/assets/hire.avif"
                  alt="Colorful 3D geometry and fraction visual blocks"
                />
              </div>
              <div className="intro">
                <Label>CBSE Class 5 Maths</Label>
                <h3>Fractions &amp; Decimals Mastery with Live Fraction Bars</h3>
                <ResourceLink>Start course</ResourceLink>
              </div>
            </Card>

            <Card className="university" href="/courses">
              <div className="university-content">
                <h3>Get started with EduX</h3>
                <p>
                  Jump into CBSE &amp; Kerala SCERT Maths and Science courses with local English
                  &amp; Malayalam voice narration.
                </p>
                <ResourceLink>Browse Course Library</ResourceLink>
              </div>
              <div className="university-image">
                <img
                  src="https://assets.21st.dev/42nd/studio/587eb46dd7563c3f35354535d5f6c995e6aa3d7b221050e769622219bbce8ca1/assets/university.avif"
                  alt="Colorful hills and learning pathway"
                />
              </div>
            </Card>

            <Card
              className="livestream photo-card"
              href="/ask"
              style={{
                background:
                  "radial-gradient(circle at 80% 20%, rgba(91,76,240,0.65), transparent 55%), linear-gradient(135deg, #0D1022 0%, #1B1848 55%, #0B253A 100%)",
              }}
            >
              <div className="photo-content">
                <Label>Live AI Tutor</Label>
                <h3>Ask questions by voice or text with a synced 2D/3D teaching board</h3>
                <ResourceLink>Open Ask AI</ResourceLink>
              </div>
            </Card>

            <Card className="engineering" href="/courses">
              <div className="square-image">
                <img
                  src="https://assets.21st.dev/42nd/studio/587eb46dd7563c3f35354535d5f6c995e6aa3d7b221050e769622219bbce8ca1/assets/engineering.avif"
                  alt="Interactive science and geometry toolkit"
                />
              </div>
              <div className="engineering-content">
                <Label>3D Lab</Label>
                <h3>Geometry, Area &amp; 3D Solids: Cubes, Cylinders &amp; Spheres</h3>
                <ResourceLink>Explore 3D Lab</ResourceLink>
              </div>
            </Card>

            <Card className="team photo-card" href="/teacher">
              <img
                src="https://assets.21st.dev/42nd/studio/587eb46dd7563c3f35354535d5f6c995e6aa3d7b221050e769622219bbce8ca1/assets/team.avif"
                alt="Educators collaborating in Teacher Studio"
              />
              <div className="photo-content">
                <Label>For Educators</Label>
                <ResourceLink>Teacher Studio</ResourceLink>
              </div>
            </Card>

            <Card className="hire" href="/courses">
              <div className="feature-image">
                <img
                  src="https://assets.21st.dev/42nd/studio/587eb46dd7563c3f35354535d5f6c995e6aa3d7b221050e769622219bbce8ca1/assets/university.avif"
                  alt="Kerala SCERT Malayalam interactive maths"
                />
              </div>
              <div className="intro">
                <Label>Kerala SCERT · മലയാളം</Label>
                <h3>അഞ്ചാം ക്ലാസ് ഗണിതം: ഭിന്നസംഖ്യകളും ചുറ്റളവും</h3>
                <ResourceLink>പഠനം തുടങ്ങാം</ResourceLink>
              </div>
            </Card>
          </div>
        </div>
      </section>
    </div>
  );
}
