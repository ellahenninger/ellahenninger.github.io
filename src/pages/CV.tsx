import { useEffect, useState } from 'react';
import CareerTimeline from '../components/CareerTimeline';
import PageHead from '../components/PageHead';
import Reveal from '../components/Reveal';
import { cvSections } from './CVData';
import type { CVItemData } from './CVData';
import cvPdf from '../assets/CV.pdf';
import './CV.css';

const sections = cvSections.map(section => ({
  ...section,
  id: section.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
}));

/** The section being read: the last one whose heading has passed the upper part of the screen */
function useCurrentSection() {
  const [current, setCurrent] = useState(sections[0].id);

  useEffect(() => {
    const update = () => {
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      const passed = sections.filter(({ id }) => {
        const top = document.getElementById(id)?.getBoundingClientRect().top;
        return top !== undefined && top < window.innerHeight * 0.3;
      });
      setCurrent((atEnd ? sections.at(-1) : passed.at(-1) ?? sections[0])!.id);
    };
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);

  return current;
}

/** Puts skill names and leading years ("2026 SPSA") in the label column */
function splitItem({ years, title, content }: CVItemData, isSkill: boolean) {
  if (isSkill) return { label: title, content };
  const leadingYear = !years && typeof content === 'string' && content.match(/^(\d{4})\s+(.+)$/s);
  if (leadingYear) return { label: leadingYear[1], content: leadingYear[2] };
  return { label: years, title, content };
}

function Entries({ title, items }: { title: string; items: CVItemData[] }) {
  // The reviewed journals are one comma-separated line in the data
  if (title === 'Reviews') {
    return (
      <ul className="cv-journals">
        {items.flatMap(item => String(item.content).split(', ')).map(journal => <li key={journal}>{journal}</li>)}
      </ul>
    );
  }

  const isSkill = title === 'Skills';
  const isPath = title === 'Education' || title === 'Working Experience' || title === 'Scholarships';
  const entries = items.map(item => ({ ...splitItem(item, isSkill), level: item.level, years: item.years }));

  return (
    <div className={isPath ? 'cv-path' : ''}>
      {entries.map((entry, index) => {
        const repeated = !isSkill && !isPath && entry.label === entries[index - 1]?.label;
        const isCurrent = entry.years?.startsWith('since');
        return (
          <div key={index} className={`entry${isCurrent ? ' current' : ''}${repeated ? ' repeated' : ''}`}>
            <div className="entry-label">{entry.label}</div>
            <div>
              {entry.title && <div className="entry-title">{entry.title}</div>}
              {entry.content && <div className="entry-text">{entry.content}</div>}
              {entry.level && (
                <div className="cv-level" aria-hidden="true">
                  {Array.from({ length: 6 }, (_, step) => (
                    <span key={step} className={step < entry.level! ? 'on' : ''} />
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function CV() {
  const current = useCurrentSection();

  return (
    <div className="page cv">
      <PageHead title="Curriculum Vitae">
        <a href={cvPdf} download="CV_Ella_Henninger.pdf" className="button">Download PDF</a>
      </PageHead>
      <CareerTimeline />
      <div className="cv-layout">
        <nav className="cv-nav" aria-label="CV sections">
          {sections.map(({ id, title }) => (
            <a key={id} href={`#${id}`} className={current === id ? 'active' : ''}>{title}</a>
          ))}
        </nav>
        <div>
          {sections.map(({ id, title, items }) => (
            <section key={id} id={id} className="cv-section">
              <h2>{title}</h2>
              <Reveal>
                <Entries title={title} items={items} />
              </Reveal>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
