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
            <span className="edux-quote-pill">EduX Pedagogy · CBSE &amp; Kerala SCERT</span>
          </div>
          <p className="quote">
            “When a child can pause a class, tap a fraction bar, and ask why in Malayalam or English
            — understanding clicks in seconds.”
          </p>
          <p className="attribution">
            <strong>Built for Ages 8–12</strong>
            <br />
            <span>Interactive Visual Teaching · Zero Cloud Voice Limits</span>
          </p>
          <WatchVideo />
        </div>
        <div className="mobile-portrait">
          <img
            src="https://assets.21st.dev/42nd/studio/91b9af214c1bf43236da625b358b7ce5d7bde5b60af99997ec750ab7b7f80ffa/assets/portrait.webp"
            alt="EduX interactive pedagogy"
          />
        </div>
        <WatchVideo mobile />
      </section>
    </div>
  );
}
