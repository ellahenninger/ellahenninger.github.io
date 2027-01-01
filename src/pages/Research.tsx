import { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import Arrow from '../components/Arrow';
import Authors from '../components/Authors';
import PageHead from '../components/PageHead';
import Reveal from '../components/Reveal';
import RichText from '../components/RichText';
import { useContent } from '../content/context';
import type { Project, ProjectType } from '../content/types';
import { withSlash } from '../pages';
import './Research.css';

type Filter = ProjectType | 'All';

const groups: { type: ProjectType; heading: string }[] = [
  { type: 'Publication', heading: 'Publications' },
  { type: 'Work in progress', heading: 'Work in progress' },
  { type: 'Policy brief', heading: 'Policy briefs' },
];

function ProjectEntry({ project }: { project: Project }) {
  const [isOpen, setIsOpen] = useState(false);
  const abstractId = useId();
  const isExternal = project.link.startsWith('http');
  const isPublished = project.type !== 'Work in progress';
  const source = [project.journal, isPublished && project.date?.slice(0, 4)].filter(Boolean).join(', ');
  // The last word and the arrow stay together on one line
  const lastSpace = project.title.lastIndexOf(' ') + 1;
  const title = (
    <>
      {project.title.slice(0, lastSpace)}
      <span className="project-title-end">{project.title.slice(lastSpace)} <Arrow external={isExternal} /></span>
    </>
  );

  return (
    <article className="project">
      <div className={`project-thumb${project.isPhoto ? ' photo' : ''}`}>
        {project.thumbnail && <img src={project.thumbnail} alt="" loading="lazy" />}
      </div>
      <div className="project-text">
        {/* The title link stretches over the whole entry, see the CSS */}
        <h3>
          {isExternal
            ? <a href={project.link} target="_blank" rel="noopener noreferrer">{title}</a>
            : <Link to={withSlash(project.link)}>{title}</Link>}
        </h3>
        {/* For the city briefs the description only repeats the title */}
        {!project.isPhoto && project.description && <p className="project-description">{project.description}</p>}
        <p className="project-authors"><Authors names={project.authors} /></p>
        <div className="project-meta">
          {source && <span>{source}</span>}
          {project.abstract && (
            <button
              type="button"
              className="abstract-toggle"
              aria-expanded={isOpen}
              aria-controls={abstractId}
              aria-label={`Abstract: ${project.title}`}
              onClick={() => setIsOpen(open => !open)}
            >
              Abstract
              <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m4 6 4 4 4-4" />
              </svg>
            </button>
          )}
        </div>
        <div id={abstractId} className={`abstract${isOpen ? ' open' : ''}`} inert={!isOpen}>
          <div><p><RichText text={project.abstract} linkClass="text-link" /></p></div>
        </div>
      </div>
    </article>
  );
}

export default function Research() {
  const { projects } = useContent().research;
  const [filter, setFilter] = useState<Filter>('All');
  // Entries wait for scrolling on the first visit only; a new filter shows its results at once
  const [hasFiltered, setHasFiltered] = useState(false);

  // Each group, newest first
  const projectsByType = groups.map(group => ({
    ...group,
    projects: projects
      .filter(project => project.type === group.type)
      .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? '')),
  }));
  const filters: { type: Filter; label: string; count: number }[] = [
    { type: 'All', label: 'All', count: projects.length },
    ...projectsByType.map(({ type, heading, projects }) => ({ type, label: heading, count: projects.length })),
  ];

  function selectFilter(type: Filter) {
    setFilter(type);
    setHasFiltered(true);
  }

  return (
    <div className="page research">
      <PageHead title="Research" />

      <div className="filters" role="group" aria-label="Filter by type">
        {filters.map(({ type, label, count }) => (
          <button
            key={type}
            type="button"
            className={filter === type ? 'active' : ''}
            aria-pressed={filter === type}
            onClick={() => selectFilter(type)}
          >
            {label} <span className="count">{count}</span>
          </button>
        ))}
      </div>

      {projectsByType
        .filter(({ type, projects }) => projects.length > 0 && (filter === 'All' || filter === type))
        .map(({ type, heading, projects }) => (
          // The filter in the key restarts the entrance animation when it changes
          <section key={`${filter}-${type}`} className={`split${hasFiltered ? ' filtered' : ''}`}>
            <h2>{heading}</h2>
            <ul>
              {projects.map(project => (
                <li key={project.id} className={project.isPhoto ? 'tile' : ''}>
                  <Reveal skip={hasFiltered}>
                    <ProjectEntry project={project} />
                  </Reveal>
                </li>
              ))}
            </ul>
          </section>
        ))}
    </div>
  );
}
