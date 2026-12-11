import React, { useState, useEffect } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

const PROJECTS = [
  {
    id: 'codesutra',
    number: '01',
    category: 'Healthcare Interoperability',
    name: 'CODESUTRA',
    description:
      'Interoperability platform integrating NAMASTE terminology with WHO ICD-11 TM2 using FHIR R4 standards.',
    features: [
      'REST APIs',
      'JWT authentication',
      'Role-based access control',
      'PostgreSQL database',
      'Prisma ORM',
    ],
    stack: [
      'Node.js',
      'Express.js',
      'PostgreSQL',
      'Prisma',
      'Docker',
      'FHIR R4',
    ],
    repoUrl: 'https://github.com/yogeshcodeshere/CodeSutra',
    repoLabel: 'yogeshcodeshere/CodeSutra',
  },
  {
    id: 'getmetipsy',
    number: '02',
    category: 'Creator Funding & Payments',
    name: 'GETMETIPSY',
    description: 'Creator funding and tipping platform.',
    features: [
      'Razorpay integration',
      'HMAC signature verification',
      'Google and GitHub OAuth 2.0',
      'NextAuth authentication',
      'Server-side route protection',
    ],
    stack: [
      'Next.js',
      'React',
      'MongoDB',
      'NextAuth.js',
      'Razorpay',
      'Tailwind CSS',
    ],
    repoUrl: 'https://github.com/yogeshcodeshere/GetMeTipsy',
    repoLabel: 'yogeshcodeshere/GetMeTipsy',
  },
  {
    id: 'acadex',
    number: '03',
    category: 'AI & Academic Systems',
    name: 'ACADEX',
    description:
      'Role-based academic management and AI document analysis platform.',
    features: [
      'Separate teacher and student dashboards',
      'Session authentication and RBAC',
      'Gemini Vision and Tesseract OCR',
      'Marksheet digitisation',
      'Syllabus and previous-paper analysis',
      'Excel export and PDF resource management',
    ],
    stack: [
      'Python',
      'Flask',
      'SQLite',
      'Gemini 2.5 Flash',
      'Tesseract OCR',
      'OpenPyXL',
    ],
    repoUrl: 'https://github.com/Rikzard/AcadeX',
    repoLabel: 'Rikzard/AcadeX',
  },
];

function ProjectTile({ project, isExpanded, hasExpanded, onToggle }) {
  const isShrunk = hasExpanded && !isExpanded;
  const stateClass = isExpanded
    ? 'is-expanded'
    : isShrunk
      ? 'is-shrunk'
      : '';

  return (
    <article
      className={`project-tile ${stateClass}`}
      onClick={() => onToggle(project.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onToggle(project.id);
        }
      }}
      role="button"
      tabIndex={0}
      aria-expanded={isExpanded}
      aria-label={`${isExpanded ? 'Collapse' : 'Expand'} ${project.name} project details`}
    >
      <div className="glass-backdrop glass-backdrop-tile" aria-hidden="true" />

      <div className="tile-inner">
        <div className="tile-meta">
          <span className="tile-num">{project.number}</span>
          <span className="tile-cat">{project.category}</span>
        </div>

        <h3 className="tile-title">{project.name}</h3>
        <p className="tile-desc">{project.description}</p>

        <div
          className={`tile-expand-panel${isExpanded ? ' open' : ''}`}
          aria-hidden={!isExpanded}
        >
          <div className="tile-expand-inner">
            <div className="tile-detail-block">
              <h4>Capabilities</h4>
              <ul className="tile-features-list">
                {project.features.map((feat) => (
                  <li key={feat}>{feat}</li>
                ))}
              </ul>
            </div>

            <div className="tile-detail-links">
              <span className="tile-repo-note">Source Repository</span>
              <a
                href={project.repoUrl}
                target="_blank"
                rel="noreferrer"
                className="tile-gh-link"
                onClick={(e) => e.stopPropagation()}
              >
                {project.repoLabel} ↗
              </a>
            </div>
          </div>
        </div>

        <div className="tile-footer">
          <p className="tile-stack">{project.stack.join(' · ')}</p>
          <span className="tile-cta">
            {isExpanded ? 'Collapse' : 'Expand'}{' '}
            <span className="tile-arrow">{isExpanded ? '✕' : '↗'}</span>
          </span>
        </div>
      </div>
    </article>
  );
}

export default function ProjectsSection() {
  const [expandedId, setExpandedId] = useState(null);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') setExpandedId(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (window.innerWidth >= 1024) return;
    const t = window.setTimeout(() => {
      ScrollTrigger.refresh();
    }, 720);
    return () => window.clearTimeout(t);
  }, [expandedId]);

  const handleToggle = (id) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  return (
    <section id="projects">
      <div className="container">
        <div className="projects-copy words-splitted" data-amount="3">
          <h2 className="title">
            SELECTED
            <br />
            <span className="text-outline">PROJECTS</span>
          </h2>
          <p className="subtitle">
            Systems built across <strong>healthcare interoperability</strong>,{' '}
            <strong>creator payments</strong> and{' '}
            <strong>AI document intelligence</strong>.
          </p>
        </div>

        <div className={`projects-grid${expandedId ? ' has-expanded' : ''}`}>
          {PROJECTS.map((project) => (
            <ProjectTile
              key={project.id}
              project={project}
              isExpanded={expandedId === project.id}
              hasExpanded={Boolean(expandedId)}
              onToggle={handleToggle}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
