import React from 'react';

const EXPERTISE_COLUMNS = [
  {
    title: 'BACKEND',
    items: [
      'Node.js & Express',
      'REST API Development',
      'Authentication & Authorization',
      'Database Design',
    ],
  },
  {
    title: 'FULL STACK',
    items: [
      'React.js & Next.js',
      'JavaScript ES6+',
      'Tailwind CSS',
      'Server-side Development',
    ],
  },
  {
    title: 'DATA & SYSTEMS',
    items: [
      'PostgreSQL & MongoDB',
      'Prisma ORM',
      'SQL & Database Management',
      'Docker & API Documentation',
    ],
  },
  {
    title: 'ARTIFICIAL INTELLIGENCE',
    items: [
      'Gemini API Integration',
      'RAG & AI Application Concepts',
      'OCR & Document Processing',
      'Intelligent Automation',
    ],
  },
];

export default function ExpertiseSection() {
  return (
    <section id="expertise">
      <div className="ov">
        <h3 className="marquee strip" data-duration="30">
          <span className="text-outline">WHAT I BUILD</span>
          <span>WHAT I BUILD</span>
        </h3>
      </div>

      <div className="container">
        <div className="cols">
          {EXPERTISE_COLUMNS.map((col) => (
            <div
              key={col.title}
              className="words-splitted"
              data-amount="1"
            >
              <h3>{col.title}</h3>
              <ul>
                {col.items.map((item) => (
                  <li key={item}>
                    <div>{item}</div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
