import React from 'react';

export default function ContactSection() {
  return (
    <section id="connect">
      <div className="container">
        <div className="about-header words-splitted" data-amount="2">
          <h2 className="title">
            LET&apos;S <span className="text-outline">CONNECT</span>
          </h2>
          <p className="subtitle">
            Open to <strong>software engineering</strong> roles,{' '}
            <strong>AI &amp; systems</strong> collaborations and building
            meaningful products together.
          </p>
        </div>

        <div className="about-grid">
          <div className="about-row">
            <span className="about-label">REACH OUT</span>
            <div className="about-links">
              <a
                href="mailto:yogeshtanwar3315@gmail.com"
                className="about-link"
              >
                <span>Email</span>
                <strong>yogeshtanwar3315@gmail.com ↗</strong>
              </a>
              <a
                href="https://github.com/yogeshcodeshere"
                target="_blank"
                rel="noreferrer"
                className="about-link"
              >
                <span>GitHub</span>
                <strong>@yogeshcodeshere ↗</strong>
              </a>
              <a
                href="https://www.linkedin.com/in/yogesh-tanwar-48562730b/"
                target="_blank"
                rel="noreferrer"
                className="about-link"
              >
                <span>LinkedIn</span>
                <strong>Yogesh-Tanwar ↗</strong>
              </a>
            </div>
          </div>
        </div>
      </div>

      <div className="ov about-marquee-wrap">
        <h3
          className="strip-row strip"
          data-duration="34"
          data-direction="reverse"
        >
          <span className="member">
            <span className="name">YOGESH TANWAR</span>
          </span>
          <span className="member">
            <span className="name text-outline">BACKEND &amp; AI</span>
          </span>
          <span className="member">
            <span className="name">FULL STACK</span>
          </span>
          <span className="member">
            <span className="name text-outline">SYSTEMS</span>
          </span>
        </h3>
      </div>
    </section>
  );
}
