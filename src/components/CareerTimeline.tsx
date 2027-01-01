import { useMemo, useState } from 'react';
import type { CSSProperties, MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import { useContent } from '../content/context';
import { readPeriod } from '../content/periods';
import type { CvSection, Project } from '../content/types';
import { withSlash } from '../pages';
import { useToday } from '../today';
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
function periods({ title: sectionTitle, items }: CvSection, now: number) {
  return arrange(
    items.flatMap(({ years = '', title = '', short }, index) => {
      const period = readPeriod(years);
      if (!period) return [];
      const { start, end, ongoing } = period;
      return [{ id: `${sectionTitle}-${index}`, start, end: end ?? now, ongoing, label: short || title, when: years, title }];
    }),
    -0.01,
  );
}

function papers(projects: Project[]) {
  return arrange(
    projects
      .filter(project => project.type === 'Publication' && project.date)
      .map(({ id, date = '', title, journal, link }) => {
        const time = Number(date.slice(0, 4)) + (Number(date.slice(5, 7)) - 1) / 12 + Number(date.slice(8, 10)) / 365;
        const when = [journal, date.slice(0, 4)].filter(Boolean).join(', ');
        return { id: `paper-${id}`, start: time, end: time, ongoing: false, label: title, when, title, link };
      }),
    // Leaves room for a finger between the dots
    0.7,
  );
}

function buildTimeline(sections: CvSection[], projects: Project[], now: number) {
  const lanes = [
    ...sections
      .filter(section => section.layout === 'periods')
      .map(section => ({ name: section.lane || section.title, marks: periods(section, now), dots: false })),
    { name: 'Papers', marks: papers(projects), dots: true },
  ].filter(lane => lane.marks.length > 0);

  const marks = lanes.flatMap(lane => lane.marks);
  const first = Math.min(...marks.map(mark => mark.start)) - 0.15;
  const last = Math.max(now, ...marks.map(mark => mark.end)) + 0.1;
  const percent = (year: number) => ((year - first) / (last - first)) * 100;
  // A year that has only just begun has no room for its label
  const years = marks.length === 0 ? [] : Array.from({ length: Math.floor(last) - Math.ceil(first) + 1 }, (_, i) => Math.ceil(first) + i)
    .filter(year => percent(year) < 94);

  return { lanes, marks, percent, years };
}

export default function CareerTimeline() {
  const { cv, research } = useContent();
  const [year, month] = useToday().split('-').map(Number);
  const now = year + (month - 1) / 12 + 1 / 24;
  const { lanes, marks: allMarks, percent, years } = useMemo(
    () => buildTimeline(cv.sections, research.projects, now),
    [cv.sections, research.projects, now],
  );
  const [selectedId, setSelectedId] = useState<string>();
  const selected = allMarks.find(mark => mark.id === selectedId) ?? allMarks.find(mark => mark.ongoing) ?? allMarks[0];

  if (!selected) return null;

  /** A tap next to a small mark still finds it */
  function selectNearest({ target, currentTarget, clientX, clientY }: MouseEvent<HTMLElement>, marks: Mark[]) {
    if (target !== currentTarget) return;
    const distances = [...currentTarget.children].map(child => {
      const { left, right, top, bottom } = child.getBoundingClientRect();
      return Math.hypot(Math.max(left - clientX, 0, clientX - right), Math.max(top - clientY, 0, clientY - bottom));
    });
    const nearest = Math.min(...distances);
    if (nearest < 24) setSelectedId(marks[distances.indexOf(nearest)].id);
  }

  return (
    <section className="timeline" aria-label="Career timeline">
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
              onClick={event => selectNearest(event, marks)}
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
                  onPointerEnter={event => event.pointerType === 'mouse' && setSelectedId(mark.id)}
                  onFocus={() => setSelectedId(mark.id)}
                  onClick={() => setSelectedId(mark.id)}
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
            {selected.link?.startsWith('/') && <Link to={withSlash(selected.link)}>{selected.title} <Arrow /></Link>}
            {!selected.link && selected.title}
          </div>
        </div>
      </div>
    </section>
  );
}
