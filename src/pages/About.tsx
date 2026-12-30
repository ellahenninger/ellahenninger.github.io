import { useState } from 'react';
import PageHead from '../components/PageHead';
import Reveal from '../components/Reveal';
import Arrow from '../components/Arrow';
import videoPoster from '../assets/video-poster.jpg';
import './About.css';

const workshops = [
  {
    title: 'Second Annual Workshop Sustainable Social Policy Research Hub',
    description: 'Paper presentation',
    date: '2026-06-02',
    location: 'LSE, London, UK',
  },
  {
    title: 'Climate Change, Inequality, and Policy Contestation',
    description: 'Paper presentation',
    date: '2025-11-10',
    location: 'LSE, London, UK',
  },
  {
    title: 'European Consortium of Political Research (ECPR) General Conference',
    description: 'Paper presentation',
    date: '2025-08-26',
    location: 'Thessaloniki, Greece',
  },
  {
    title: 'Environmental Politics and Governance Conference',
    description: 'Paper presentation',
    date: '2025-06-10',
    location: 'Sachseln, Switzerland',
  },
];

const mapUrl = 'https://www.google.com/maps?q=Haldeneggsteig+4,+8092+Zürich';

function formatDate(date: string) {
  return new Date(date).toLocaleDateString('en-GB', { year: 'numeric', month: 'short', day: 'numeric' });
}

/** Contacts YouTube only after the visitor presses play. */
function Video() {
  const [playing, setPlaying] = useState(false);

  if (playing) {
    return (
      <iframe
        className="video"
        src="https://www.youtube-nocookie.com/embed/LByztVHYzls?autoplay=1&cc_load_policy=1"
        title="Video: key research findings"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
      />
    );
  }

  return (
    <button type="button" className="video video-cover" onClick={() => setPlaying(true)}>
      <img src={videoPoster} alt="" width={960} height={540} loading="lazy" />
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
function OfficeMap() {
  const [shown, setShown] = useState(false);

  if (shown) {
    return (
      <iframe
        className="map"
        title="Map of the ETH Zürich office"
        src={`${mapUrl}&output=embed`}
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
  return (
    <div className="page about">
      <PageHead title="About" />

      <section className="split">
        <h2>My Research</h2>
        <div className="about-prose">
          <p>
              I am a third-year doctoral student at ETH Zurich, Switzerland in the&nbsp;
              <a href="https://ib.ethz.ch/" target="_blank" rel="noopener noreferrer" className="text-link">
              IPEEP
              </a> (International Political Economy and Environmental Politics) Group which is part of the&nbsp;
              <a href="https://cis.ethz.ch/" target="_blank" rel="noopener noreferrer" className="text-link">
              CIS
              </a> (Center for Comparative and International Studies).
          </p>
          <p>
              My research interests center on how environmental governance takes shape and how citizens respond to it. I examine which actors influence pollution mitigation across different contexts, assessing their incentives and capacities through qualitative and mixed methods. I also study public opinion, focusing on environmental policy support and responsibility allocation, asking how trust shapes support and perceptions of who should address pollution and who is capable of doing so, using quantitative (experimental) methods. In addition, my work investigates the political and attitudinal consequences of environmental stress, using variation in air pollution as a subtle but chronic shock to understand how everyday exposure affects government satisfaction and other political attitudes.
          </p>
          <p>
              My work has been published in <em>PNAS</em>, <em>PLOS Climate</em>, <em>Ecological Economics</em>, and <em>The Journal of Environment & Development</em>. I have acted as a reviewer for articles submitted to the <em>British Journal of Political Science</em>, <em>Journal of European Public Policy</em>, <em>Environmental Politics</em>, <em>Global Environmental Politics</em>, and <em>Environment and Development Economics</em>.
          </p>
        </div>
      </section>

      <Reveal>
        <section className="split">
          <h2>Key Research Findings</h2>
          <div>
            <p>
              As part of the final workshop of the project "Designing Environmentally Effective and Politically Feasible Policies for Cleaner Urban Air in the Global South", my colleague E. Keith Smith and I summarise our key research findings from extensive fieldwork, and online and in-person surveys across Africa and Asia.
            </p>
            <Video />
            <p className="entry-note">Playing the video loads content from YouTube.</p>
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
                  <div className="entry-note">{workshop.description}, {workshop.location}</div>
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
              <address>
                <strong>ETH Zürich</strong><br />
                Internat. Beziehungen, Bernauer<br />
                IFW C 40.5<br />
                Haldeneggsteig 4<br />
                8092 Zürich<br />
                Switzerland
              </address>
              <dl>
                <dt>Email</dt>
                <dd><a className="text-link" href="mailto:ella.henninger@ir.gess.ethz.ch">ella.henninger@ir.gess.ethz.ch</a></dd>
                <dt>Profile</dt>
                <dd><a href="https://gess.ethz.ch/en/the-department/people/person-detail.MzE3MDEz.TGlzdC81MTIsNjE4MTIwODY=.html" target="_blank" rel="noopener noreferrer"><span className="text-link">ETH Zürich Profile</span> <Arrow external /></a></dd>
              </dl>
            </div>
            <OfficeMap />
          </div>
        </section>
      </Reveal>
    </div>
  );
}
