"use client";

import Link from "next/link";

function WatchVideo({ mobile = false }) {
  return (
    <Link className={`watch-video ${mobile ? "mobile-button" : "desktop-button"}`} href="/courses">
      Experience a live class
    </Link>
  );
}

export default function SpotifyTestimonial() {
  return (
    <div className="testimonial-section">
      <section className="spotify-testimonial" aria-label="EduX Learning Spotlight">
        <div className="testimonial-content">
          <div className="quote-logo">
            <span className="edux-quote-pill">EduX Learning · CBSE &amp; Kerala SCERT</span>
          </div>
          <p className="quote">
            “When a child can pause a class, tap a fraction bar, and ask why in Malayalam or English
            — understanding clicks in seconds.”
          </p>
          <p className="attribution">
            <strong>Built for Ages 8–12</strong>
            <br />
            <span>English &amp; Malayalam · Interactive Visual Learning</span>
          </p>
          <WatchVideo />
        </div>
        <div className="mobile-portrait">
          <img
            src="/images/landing/spotlight-family.jpg"
            alt="Mother and child smiling together while learning with an interactive tablet lesson"
          />
        </div>
        <WatchVideo mobile />
      </section>
    </div>
  );
}
