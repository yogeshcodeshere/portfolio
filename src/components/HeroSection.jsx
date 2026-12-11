import React from 'react';

export default function HeroSection() {
  return (
    <section id="home">
      <div className="container">
        <h1 id="main-title" className="title">
          YOGESH <span className="text-outline">TANWAR</span>
        </h1>
        <p id="main-description" className="subtitle">
          Computer Engineering student &amp; developer building{' '}
          <strong>backend architectures</strong>,{' '}
          <strong>full-stack systems</strong> and{' '}
          <strong>AI-powered applications</strong> — turning complex ideas into{' '}
          <strong>functional products.</strong>
        </p>
      </div>
    </section>
  );
}
