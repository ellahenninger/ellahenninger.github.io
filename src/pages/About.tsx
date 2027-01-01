import { useState } from 'react';
import PageHead from '../components/PageHead';
import Reveal from '../components/Reveal';
import Arrow from '../components/Arrow';
import RichText, { Paragraphs } from '../components/RichText';
import { useContent } from '../content/context';
import './About.css';

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sept', 'Oct', 'Nov', 'Dec'];

/** "2025-09-04" becomes "4 Sept 2025", the same in every browser and time zone */
function formatDate(date: string) {
  const [year, month, day] = date.split('-').map(Number);
  return `${day} ${months[month - 1]} ${year}`;
}

/** Contacts YouTube only after the visitor presses play. */
function Video({ id, poster }: { id: string; poster?: string }) {
  const [playing, setPlaying] = useState(false);

  if (playing) {
    return (
      <iframe
        className="video"
        src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&cc_load_policy=1`}
        title="Video: key research findings"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
      />
    );
  }

  return (
    <button type="button" className="video video-cover" onClick={() => setPlaying(true)}>
      {poster && <img src={poster} alt="" width={960} height={540} loading="lazy" />}
      <span className="video-play">
        <svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor" aria-hidden="true">
          <path d="M4 2.2v11.6L13.5 8z" />
        </svg>
        Play video
      </span>
    </button>
  );
}

/** Contacts Google only after the visitor asks for the map. */
function OfficeMap({ query }: { query: string }) {
  const [shown, setShown] = useState(false);

  if (shown) {
    return (
      <iframe
        className="map"
        title="Map of the ETH Zürich office"
        src={`https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed`}
        referrerPolicy="no-referrer"
        allowFullScreen
      />
    );
  }

  return (
    <p className="map-actions">
      <button type="button" className="button" onClick={() => setShown(true)}>Show map</button>
      <span className="entry-note">Loads content from Google Maps</span>
    </p>
  );
}

export default function About() {
  const { about, contact } = useContent();
  const workshops = [...about.workshops].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="page about">
      <PageHead title="About" />

      <section className="split">
        <h2>My Research</h2>
        <div className="about-prose">
          <Paragraphs text={about.research} linkClass="text-link" />
        </div>
      </section>

      <Reveal>
        <section className="split">
          <h2>Key Research Findings</h2>
          <div>
            <Paragraphs text={about.findings} linkClass="text-link" />
            {about.videoId && (
              <>
                <Video key={about.videoId} id={about.videoId} poster={about.videoPoster} />
                <p className="entry-note">Playing the video loads content from YouTube.</p>
              </>
            )}
          </div>
        </section>
      </Reveal>

      <Reveal>
        <section className="split">
          <h2>Workshops &amp; Conferences</h2>
          <ul>
            {workshops.map(workshop => (
              <li key={workshop.title} className="entry">
                <div className="entry-label">{formatDate(workshop.date)}</div>
                <div>
                  <div className="entry-title">{workshop.title}</div>
                  <div className="entry-note">{[workshop.description, workshop.location].filter(Boolean).join(', ')}</div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </Reveal>

      <Reveal>
        <section className="split" id="contact">
          <h2>Contact</h2>
          <div>
            <div className="contact">
              <address><RichText text={contact.address} linkClass="text-link" /></address>
              <dl>
                <dt>Email</dt>
                <dd><a className="text-link" href={`mailto:${contact.email}`}>{contact.email}</a></dd>
                {contact.profile && (
                  <>
                    <dt>Profile</dt>
                    <dd><a href={contact.profile} target="_blank" rel="noopener noreferrer"><span className="text-link">ETH Zürich Profile</span> <Arrow external /></a></dd>
                  </>
                )}
              </dl>
            </div>
            {contact.mapQuery && <OfficeMap query={contact.mapQuery} />}
          </div>
        </section>
      </Reveal>
    </div>
  );
}
