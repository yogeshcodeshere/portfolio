import React from 'react';

export default function AboutSection() {
  return (
    <section id="about">
      <div className="container">
        <div className="about-header words-splitted" data-amount="2">
          <h2 className="title">
            ABOUT <span className="text-outline">ME</span>
          </h2>
          <p className="subtitle">
            <strong>Yogesh Tanwar</strong> — Computer Engineering undergraduate
            focused on <strong>backend systems</strong>,{' '}
            <strong>full-stack products</strong> and{' '}
            <strong>applied AI</strong>.
          </p>
        </div>

        <div className="about-grid">
          <div className="about-row">
            <span className="about-label">EDUCATION</span>
            <div className="about-value">
              <strong>B.E. Computer Engineering</strong>
              <span>
                SIES Graduate School of Technology, Nerul, Navi Mumbai
              </span>
            </div>
          </div>

          <div className="about-row">
            <span className="about-label">POSITIONS</span>
            <div className="about-value">
              <span>CSI Tech Team Member, 2026–2027</span>
              <span>
                Training &amp; Placement Cell Coordinator, SIES GST, 2026–2027
              </span>
            </div>
          </div>

          <div className="about-row">
            <span className="about-label">ACHIEVEMENT</span>
            <div className="about-value">
              <strong>Runner-up, Qiskit Hackathon</strong>
              <span>Organized by NMIMS College</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
