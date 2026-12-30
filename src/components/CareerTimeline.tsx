import { useState } from 'react';
import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { cvSections } from '../pages/CVData';
import { projects } from '../pages/projectsData';
import Arrow from './Arrow';
import './CareerTimeline.css';

interface Mark {
  id: string;
  start: number;
  end: number;
  /** Row inside the lane, for marks that overlap in time */
  row: number;
  ongoing: boolean;
  label: string;
  when: string;
  title: string;
  link?: string;
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const today = new Date();
const now = today.getFullYear() + today.getMonth() / 12 + 1 / 24;

/** "Sept. 2021" becomes the middle of that month, in years */
function toYears(text: string) {
  const match = text.match(/([A-Za-z]{3})[a-z]*\.?\s+(\d{4})/);
  return match ? Number(match[2]) + (MONTHS.indexOf(match[1].toLowerCase()) + 0.5) / 12 : NaN;
}

/** Puts each mark in the first row where it does not touch the one before it */
function arrange(marks: Omit<Mark, 'row'>[], gap: number): Mark[] {
  const rowEnds: number[] = [];
  return [...marks]
    .sort((a, b) => a.start - b.start)
    .map(mark => {
      const free = rowEnds.findIndex(end => mark.start - end >= gap);
      const row = free === -1 ? rowEnds.length : free;
      rowEnds[row] = mark.end;
      return { ...mark, row };
    });
}

/** Reads the periods straight from the CV entries, so the chart follows the text */
function periods(sectionTitle: string) {
  const items = cvSections.find(section => section.title === sectionTitle)?.items ?? [];
  return arrange(
    items.flatMap(({ years = '', title = '', short }, index) => {
      const [from, to] = years.split('–');
      const start = toYears(from);
      const ongoing = years.startsWith('since');
      const end = ongoing ? now : toYears(to ?? '');
      if (Number.isNaN(start) || Number.isNaN(end)) return [];
      return [{ id: `${sectionTitle}-${index}`, start, end, ongoing, label: short ?? title, when: years, title }];
    }),
    -0.01,
  );
}

const papers = arrange(
  projects
    .filter(project => project.tags.includes('Publication') && project.date)
    .map(({ id, date = '', title, journal = '', link }) => {
      const time = Number(date.slice(0, 4)) + (Number(date.slice(5, 7)) - 1) / 12 + Number(date.slice(8, 10)) / 365;
      return { id: `paper-${id}`, start: time, end: time, ongoing: false, label: title, when: `${journal}, ${date.slice(0, 4)}`, title, link };
    }),
  0.45,
);

const lanes = [
  { name: 'Studies', marks: periods('Education') },
  { name: 'Work', marks: periods('Working Experience') },
  { name: 'Scholarships', marks: periods('Scholarships') },
  { name: 'Papers', marks: papers, dots: true },
];

const allMarks = lanes.flatMap(lane => lane.marks);
const first = Math.min(...allMarks.map(mark => mark.start)) - 0.15;
const last = Math.max(now, ...allMarks.map(mark => mark.end)) + 0.1;
const percent = (year: number) => ((year - first) / (last - first)) * 100;
// A year that has only just begun has no room for its label
const years = Array.from({ length: Math.floor(last) - Math.ceil(first) + 1 }, (_, i) => Math.ceil(first) + i)
  .filter(year => percent(year) < 94);

export default function CareerTimeline() {
  const [selected, setSelected] = useState(allMarks.find(mark => mark.ongoing) ?? allMarks[0]);

  return (
    <section className="timeline" aria-label="Timeline of studies, work, scholarships and papers">
      <div className="timeline-chart">
        <div className="timeline-years" aria-hidden="true">
          {years.map(year => (
            <span key={year} style={{ left: `${percent(year)}%` }}>{year}</span>
          ))}
        </div>
        {lanes.map(({ name, marks, dots }) => (
          <div className="timeline-lane" key={name}>
            <h2>{name}</h2>
            <div
              className={`timeline-track${dots ? ' dots' : ''}`}
              style={{ '--rows': Math.max(...marks.map(mark => mark.row)) + 1 } as CSSProperties}
            >
              {marks.map(mark => (
                <button
                  key={mark.id}
                  type="button"
                  className={`${mark.ongoing ? 'ongoing' : ''}${selected.id === mark.id ? ' selected' : ''}`}
                  style={{
                    left: `${percent(mark.start)}%`,
                    width: dots ? undefined : `${percent(mark.end) - percent(mark.start)}%`,
                    '--row': mark.row,
                    '--delay': `${percent(mark.start) * 9}ms`,
                  } as CSSProperties}
                  aria-label={`${mark.title}, ${mark.when}`}
                  aria-pressed={selected.id === mark.id}
                  onPointerEnter={event => event.pointerType === 'mouse' && setSelected(mark)}
                  onFocus={() => setSelected(mark)}
                  onClick={() => setSelected(mark)}
                >
                  {!dots && <span>{mark.label}</span>}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="timeline-detail" aria-live="polite">
        <div key={selected.id}>
          <div className="entry-label">{selected.when}</div>
          <div className="entry-title">
            {selected.link?.startsWith('http') && (
              <a href={selected.link} target="_blank" rel="noopener noreferrer">{selected.title} <Arrow external /></a>
            )}
            {selected.link?.startsWith('/') && <Link to={selected.link}>{selected.title} <Arrow /></Link>}
            {!selected.link && selected.title}
          </div>
        </div>
      </div>
    </section>
  );
}
