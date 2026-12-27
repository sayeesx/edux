"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import menus from "./menu.json";

const counts = [
  [4, 4, 3, 3],
  [4, 4, 3, 5],
];

function CTA({ demo = false, small = false }) {
  return (
    <Link
      className={`cta ${demo ? "demo" : ""} ${small ? "small" : ""}`}
      href={demo ? "/courses" : "/register"}
    >
      <span>{demo ? "Explore courses" : "Start learning free"}</span>
      {!small && (
        <span className="arrow" aria-hidden="true">
          <i className="bi bi-arrow-right" />
          <i className="bi bi-arrow-right" />
        </span>
      )}
    </Link>
  );
}

export default function HeroAndNavigation() {
  const router = useRouter();
  const [active, setActive] = useState(null);
  const [search, setSearch] = useState(false);
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState("Search");
  const [tab, setTab] = useState("All");
  const [mobile, setMobile] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const timer = useRef();
  const input = useRef();
  const heroVideoRef = useRef(null);
  const lastSourceRef = useRef(null);

  useEffect(() => {
    const vid = heroVideoRef.current;
    if (!vid) return;
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const pauseAtStart = () => {
      vid.pause();
      if (vid.readyState >= 1) vid.currentTime = 0;
    };
    const syncMotion = () => {
      if (mq?.matches) {
        pauseAtStart();
      } else {
        vid.muted = true;
        vid.play?.().catch(() => {});
      }
    };
    const onLoadedMetadata = () => {
      if (mq?.matches) pauseAtStart();
    };
    const onPlay = () => {
      if (mq?.matches) pauseAtStart();
    };
    const onLastSourceError = () => {
      setVideoFailed(true);
    };
    const lastSource = lastSourceRef.current;
    // Check immediately and on loadstart/error/abort in case both sources failed before listener attach
    const checkNoSource = () => {
      if (vid.networkState === HTMLMediaElement.NETWORK_NO_SOURCE && vid.readyState === 0) {
        setVideoFailed(true);
      }
    };
    syncMotion();
    vid.addEventListener("loadedmetadata", onLoadedMetadata);
    vid.addEventListener("play", onPlay);
    vid.addEventListener("emptied", checkNoSource);
    lastSource?.addEventListener("error", onLastSourceError);
    const noSourceTimer = window.setTimeout(checkNoSource, 1200);
    if (mq?.addEventListener) mq.addEventListener("change", syncMotion);
    else mq?.addListener?.(syncMotion);
    return () => {
      window.clearTimeout(noSourceTimer);
      vid.removeEventListener("loadedmetadata", onLoadedMetadata);
      vid.removeEventListener("play", onPlay);
      vid.removeEventListener("emptied", checkNoSource);
      lastSource?.removeEventListener("error", onLastSourceError);
      if (mq?.removeEventListener) mq.removeEventListener("change", syncMotion);
      else mq?.removeListener?.(syncMotion);
    };
  }, []);

  useEffect(() => {
    const key = (e) => {
      if (e.key === "Escape") {
        setSearch(false);
        setActive(null);
        setMobile(false);
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearch((s) => !s);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);

  useEffect(() => {
    if (search) input.current?.focus();
  }, [search]);

  const open = (k) => {
    clearTimeout(timer.current);
    setActive(k);
  };
  const leave = () => {
    timer.current = setTimeout(() => setActive(null), 130);
  };

  const panel = menus.find((m) => m.key === active);
  let offset = 0;
  const results = menus
    .flatMap((m) => m.links)
    .filter((l) => l.title && l.title.toLowerCase().includes(query.toLowerCase()));

  return (
    <div id="hero">
      {videoFailed ? (
        <img
          className="hero-video hero-video-live"
          src="/images/landing/hero-world.jpg"
          alt="EduX learning landscape with rotating windmill, cobalt coil spring, white funnel turning geometric shapes into glossy balls along an orange trough, magnifying glass, pencil stand, mailbox, and ascending steps"
        />
      ) : (
        <video
          ref={heroVideoRef}
          className="hero-video hero-video-live"
          poster="/images/landing/hero-world.jpg"
          muted
          loop
          playsInline
          preload="auto"
          disablePictureInPicture
          aria-label="Fixed-camera looping 3D animation of the EduX learning landscape with rotating windmill fans, a jumpy cobalt coil spring, and geometric shapes going through a white funnel and coming out as glossy balls along an orange trough"
        >
          <source src="/videos/landing/hero-world.webm" type="video/webm" />
          <source
            ref={lastSourceRef}
            src="/videos/landing/hero-world.mp4"
            type="video/mp4"
            onError={() => setVideoFailed(true)}
          />
          <img
            className="hero-video hero-video-live"
            src="/images/landing/hero-world.jpg"
            alt="EduX learning landscape"
          />
        </video>
      )}
      <div className="hero-scrim" aria-hidden="true" />
      <header onMouseLeave={leave}>
        <nav onMouseEnter={() => clearTimeout(timer.current)}>
          <Link className="brand-edux" href="/">
            <span className="brand-mark">EX</span>
            <span>EduX</span>
          </Link>
          <div className="navlinks">
            {menus.map((m) => (
              <button
                key={m.key}
                type="button"
                onMouseEnter={() => open(m.key)}
                onFocus={() => open(m.key)}
                onClick={() => open(m.key)}
                aria-expanded={active === m.key}
                className={active === m.key ? "active" : ""}
              >
                {m.key[0].toUpperCase() + m.key.slice(1)}
              </button>
            ))}
            <Link href="/courses" onMouseEnter={() => setActive(null)}>
              Courses
            </Link>
            <Link href="/ask" onMouseEnter={() => setActive(null)}>
              Ask AI
            </Link>
            <Link href="/teacher" onMouseEnter={() => setActive(null)}>
              Teachers
            </Link>
            <Link href="/parent" onMouseEnter={() => setActive(null)}>
              Parents
            </Link>
          </div>
          <div className="nav-actions">
            <button
              type="button"
              className="search-button"
              onClick={() => {
                setSearch(true);
                setActive(null);
              }}
              aria-label="Search EduX"
            >
              <kbd>⌘</kbd>
              <kbd>K</kbd>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <circle cx="10" cy="10" r="6" />
                <path d="m15 15 5 5" />
              </svg>
            </button>
            <Link className="login" href="/login">
              Log in
            </Link>
            <CTA demo small />
            <CTA small />
            <button
              type="button"
              className="hamburger"
              onClick={() => setMobile(!mobile)}
              aria-label="Toggle menu"
            >
              <i className={`bi ${mobile ? "bi-x-lg" : "bi-list"}`} aria-hidden="true" />
            </button>
          </div>
        </nav>

        {panel && (
          <div className={`mega ${active}`} onMouseEnter={() => clearTimeout(timer.current)}>
            <div className="mega-links">
              {counts[menus.indexOf(panel)].map((count, i) => {
                const links = panel.links.slice(offset, offset + count);
                offset += count;
                return (
                  <div className="menu-column" key={i}>
                    <h3>{panel.groups[i]}</h3>
                    {links.map((l) => (
                      <Link href={l.url} key={l.title} onClick={() => setActive(null)}>
                        <span
                          className="menu-icon"
                          style={{ background: l.bg || "#f4f3f0", color: l.fg || "#1b1a18" }}
                        >
                          <i className={`bi ${l.bi || "bi-circle"}`} style={{ fontSize: 16 }} />
                        </span>
                        <span>{l.title}</span>
                      </Link>
                    ))}
                  </div>
                );
              })}
            </div>
            <Link className="menu-ad" href={panel.links.at(-1).url} onClick={() => setActive(null)}>
              <img src={panel.links.at(-1).img} alt="" />
              <div>
                <h3>{panel.ad.label}</h3>
                <p>{panel.ad.title}</p>
              </div>
            </Link>
          </div>
        )}

        {mobile && (
          <div className="mobile-menu">
            <Link href="/courses" onClick={() => setMobile(false)}>
              Courses
            </Link>
            <Link href="/ask" onClick={() => setMobile(false)}>
              Ask AI Tutor
            </Link>
            <Link href="/student" onClick={() => setMobile(false)}>
              Student Dashboard
            </Link>
            <Link href="/teacher" onClick={() => setMobile(false)}>
              Teacher Studio
            </Link>
            <Link href="/parent" onClick={() => setMobile(false)}>
              Parent Dashboard
            </Link>
            <Link href="/login" onClick={() => setMobile(false)}>
              Log in
            </Link>
          </div>
        )}
      </header>

      <div className="hero-content">
        <h1>
          Make learning feel
          <br />
          like magic
        </h1>
        <div className="hero-right">
          <p>
            An AI teacher that explains, animates, and adapts to every child — in English &amp;
            Malayalam.
          </p>
          <div className="hero-buttons">
            <CTA />
            <CTA demo />
          </div>
          <div className="cli">
            <div className="cli-trigger">
              <span>Built for</span>
              <span className="cli-badges">
                <span className="cli-pill">CBSE</span>
                <span className="cli-pill">Kerala SCERT</span>
                <span className="cli-pill">Ages 8–12</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      {search && (
        <div
          className="search-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setSearch(false);
          }}
        >
          <div className="search-dialog" role="dialog" aria-label="Search EduX">
            <div className="search-top">
              <span><i className="bi bi-search" aria-hidden="true" /></span>
              <input
                ref={input}
                role="combobox"
                aria-expanded="true"
                placeholder="Search courses, fractions, water cycle, or ask the AI tutor..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && query.trim()) {
                    setSearch(false);
                    router.push(`/ask?q=${encodeURIComponent(query.trim())}`);
                  }
                }}
              />
              <div>
                {["Search", "Ask AI"].map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={mode === m ? "selected" : ""}
                    onClick={() => setMode(m)}
                  >
                    <i className={`bi ${m === "Search" ? "bi-search" : "bi-stars"}`} aria-hidden="true" style={{ marginRight: 4 }} />
                    {m}
                  </button>
                ))}
              </div>
            </div>
            <Link
              className="ask"
              href={query.trim() ? `/ask?q=${encodeURIComponent(query.trim())}` : "/ask"}
              onClick={() => setSearch(false)}
            >
              <span className="brand-mark" style={{ width: 22, height: 22, fontSize: 10 }}>
                EX
              </span>
              Ask EduX AI <strong>{query}</strong>
              <small>Start tutoring session ↵</small>
            </Link>
            {query && (
              <>
                <div className="search-tabs">
                  {["All", "Courses", "Portals"].map((t) => (
                    <button
                      key={t}
                      type="button"
                      className={tab === t ? "selected" : ""}
                      onClick={() => setTab(t)}
                    >
                      {t} ({results.length})
                    </button>
                  ))}
                </div>
                <div className="search-results">
                  {results.map((l, i) => (
                    <Link key={l.url + i} href={l.url} onClick={() => setSearch(false)}>
                      <small>EduX</small>
                      <p><i className="bi bi-house-door" aria-hidden="true" style={{ marginRight: 6 }} />{l.title}</p>
                      <small>Open {l.title} in EduX</small>
                    </Link>
                  ))}
                  {!results.length && <p>Press Enter to ask the EduX AI Tutor directly.</p>}
                </div>
                <div className="powered">EduX Bilingual Search &amp; Tutor</div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
