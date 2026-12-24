"use client";

import Link from "next/link";
import groups from "./footer-data.json";

function Arrow() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M4 12h16M13 5l7 7-7 7" />
    </svg>
  );
}

function Action({ children, href, secondary = false }) {
  return (
    <Link className={`btn ${secondary ? "secondary" : ""}`} href={href}>
      <span>{children}</span>
      <span className="arrow-track">
        <span className="arrow">
          <Arrow />
        </span>
        <span className="arrow">
          <Arrow />
        </span>
      </span>
    </Link>
  );
}

export default function Footer() {
  return (
    <div>
      <footer className="section_footer">
        <div className="footer-action_intro">
          <h2>Turn curiosity into mastery today</h2>
          <p>Free for students, parents, and teachers. CBSE &amp; Kerala SCERT in English &amp; Malayalam.</p>
          <div className="actions">
            <Action href="/register">Start learning free</Action>
            <Action secondary href="/courses">
              Explore courses
            </Action>
          </div>
        </div>
        <div className="footer_stack">
          <div className="footer_spacer" />
          <div className="footer_video">
            <video
              src="/videos/landing/footer-hills.webm"
              poster="/images/landing/footer-hills.jpg"
              autoPlay
              muted
              loop
              playsInline
              preload="auto"
              aria-label="Animated 3D emerald hills with glossy blue slide, rainbow arch, and candy-colored sphere valley"
            />
          </div>
          <div className="footer_wrapper">
            <div className="footer_content">
              <div className="footer_grid">
                {groups.map((group) => (
                  <div
                    key={group.title}
                    className={`footer-list-wrap group-${group.title.toLowerCase().replace(" ", "-")}`}
                  >
                    <h3>{group.title}</h3>
                    <ul>
                      {group.links.map((link) => (
                        <li key={link.text}>
                          <Link className="footer-link" href={link.href}>
                            {link.text}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
              <div className="footer_credit-bar">
                <div className="footer_brand">
                  <Link href="/" className="footer-brand-edux">
                    <span className="footer-brand-mark">EX</span>
                    <span>EduX</span>
                  </Link>
                </div>
                <div className="footer_credit">
                  <div>© 2026 EduX Interactive AI Learning Platform</div>
                  <div className="credit-art">
                    CBSE &amp; Kerala SCERT · English &amp; മലയാളം · Child-Safe by Design
                  </div>
                </div>
                <div className="social_list">
                  <Link className="social_link" href="/courses" aria-label="Courses">
                    <i className="bi bi-book-half" style={{ fontSize: 18, color: "#1b1a18" }} />
                  </Link>
                  <Link className="social_link" href="/ask" aria-label="Ask AI Tutor">
                    <i className="bi bi-stars" style={{ fontSize: 18, color: "#1b1a18" }} />
                  </Link>
                  <Link className="social_link" href="/teacher" aria-label="Teacher Studio">
                    <i className="bi bi-mortarboard-fill" style={{ fontSize: 18, color: "#1b1a18" }} />
                  </Link>
                  <Link className="social_link" href="/parent" aria-label="Parent Dashboard">
                    <i className="bi bi-shield-check" style={{ fontSize: 18, color: "#1b1a18" }} />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
