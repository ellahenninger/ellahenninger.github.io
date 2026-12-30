import { useEffect, useMemo, useState } from 'react';
import CareerTimeline from '../components/CareerTimeline';
import PageHead from '../components/PageHead';
import Reveal from '../components/Reveal';
import RichText from '../components/RichText';
import { useContent } from '../content/context';
import type { CvItem, CvLayout, CvSection } from '../content/types';
import './CV.css';

/** Adds the id that the side menu links to */
function withIds(sections: CvSection[]) {
  return sections.map((section, index) => ({
    ...section,
    id: section.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || `section-${index + 1}`,
  }));
}

/** The section being read: the last one whose heading has passed the upper part of the screen */
function useCurrentSection(sections: { id: string }[]) {
  const [current, setCurrent] = useState<string | undefined>(sections[0]?.id);

  useEffect(() => {
    const update = () => {
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      const passed = sections.filter(({ id }) => {
        const top = document.getElementById(id)?.getBoundingClientRect().top;
        return top !== undefined && top < window.innerHeight * 0.3;
      });
      setCurrent((atEnd ? sections.at(-1) : passed.at(-1) ?? sections[0])?.id);
    };
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, [sections]);

  return current;
}

/** Puts skill names and leading years ("2026 SPSA") in the label column */
function splitItem({ years, title, content }: CvItem, isSkill: boolean) {
  if (isSkill) return { label: title, content };
  const leadingYear = !years && content?.match(/^(\d{4})\s+(.+)$/s);
  if (leadingYear) return { label: leadingYear[1], content: leadingYear[2] };
  return { label: years, title, content };
}

function Entries({ layout, items }: { layout: CvLayout; items: CvItem[] }) {
  // Journal names are written as comma-separated lines
  if (layout === 'journals') {
    return (
      <ul className="cv-journals">
        {items.flatMap(item => (item.content ?? '').split(/,\s+/)).filter(Boolean).map(journal => <li key={journal}>{journal}</li>)}
      </ul>
    );
  }

  const isSkill = layout === 'skills';
  const isPath = layout === 'periods';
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
              {entry.content && <div className="entry-text"><RichText text={entry.content} /></div>}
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
  const { cv } = useContent();
  const sections = useMemo(() => withIds(cv.sections), [cv.sections]);
  const current = useCurrentSection(sections);

  return (
    <div className="page cv">
      <PageHead title="Curriculum Vitae">
        {cv.pdf && <a href={cv.pdf} download="CV_Ella_Henninger.pdf" className="button">Download PDF</a>}
      </PageHead>
      <CareerTimeline />
      <div className="cv-layout">
        <nav className="cv-nav" aria-label="CV sections">
          {sections.map(({ id, title }) => (
            <a key={id} href={`#${id}`} className={current === id ? 'active' : ''}>{title}</a>
          ))}
        </nav>
        <div>
          {sections.map(({ id, title, layout, items }) => (
            <section key={id} id={id} className="cv-section">
              <h2>{title}</h2>
              <Reveal>
                <Entries layout={layout} items={items} />
              </Reveal>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
