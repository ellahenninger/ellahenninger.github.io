// Runs while the site is built (see scripts/pages.ts), never in the browser. It writes every page as
// complete HTML, so that search engines and AI agents can read the site without running JavaScript.
import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import App from './App';
import { bundledContent as content } from './content/bundled';
import type { Project } from './content/types';
import { findOwnPage, pageTitle, withSlash } from './pages';

const origin = 'https://ellahenninger.github.io';
const name = 'Ella Henninger';
const personId = `${origin}/#person`;
const { home, about, research, contact } = content;

const addressOf = (path: string) => origin + encodeURI(path);
const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Text without markup and line breaks */
function plain(text = '') {
  return text.replace(/\[([^\]]+)\]\((?:[^()\s]|\([^()\s]*\))+\)/g, '$1').replace(/\*/g, '').replace(/\s+/g, ' ').trim();
}

/** Ends after a whole word, at a length search engines show */
function shorten(text: string, length = 160) {
  return text.length <= length ? text : `${text.slice(0, length - 1).replace(/\s+\S*$/, '').replace(/[,;:.]$/, '')}…`;
}

/** Names such as "Majority World" keep their capitals */
const topics = home.interests.map(topic => (/\s[A-Z]/.test(topic) ? topic : topic.toLowerCase())).join(', ');
const role = home.role.split('\n').join(', ');
const newestFirst = [...research.projects].sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''));
const ownPages = research.projects.filter(project => project.link.startsWith('/'));
export const paths = ['/', '/about/', '/research/', '/teaching/', '/cv/', ...ownPages.map(project => withSlash(project.link))];

function describe(path: string) {
  const project = findOwnPage(path, content);
  if (project) return shorten(plain(project.abstract || project.description) || `${project.type} by ${project.authors}.`);
  switch (path) {
    case '/': return shorten(`${name}, ${role}. ${plain(home.intro)}`, 300);
    case '/about/': return shorten(plain(about.research), 300);
    case '/research/': return `Publications, work in progress and policy briefs by ${name} on ${topics}.`;
    case '/teaching/': return `Courses taught by ${name}, ${role}.`;
    default: return `Curriculum vitae of ${name}, ${role}: education, work experience, publications and conferences.`;
  }
}

// Structured data, see https://schema.org
const institution = plain(contact.address.split('\n')[0]);
const person = {
  '@type': 'Person',
  '@id': personId,
  name,
  givenName: 'Ella',
  familyName: 'Henninger',
  url: `${origin}/`,
  image: addressOf(home.portrait),
  jobTitle: home.role.split('\n'),
  description: plain(home.intro),
  affiliation: { '@type': 'CollegeOrUniversity', name: institution },
  knowsAbout: home.interests,
  sameAs: [contact.profile, contact.scholar, contact.orcid, contact.linkedin, contact.github].filter(Boolean),
};

function describeWork(project: Project) {
  const isOwnPage = project.link.startsWith('/');
  return {
    '@type': project.type === 'Policy brief' ? 'Report' : 'ScholarlyArticle',
    name: project.title,
    headline: project.title,
    url: isOwnPage ? addressOf(withSlash(project.link)) : project.link,
    author: (project.authors ?? '').split(',').map(author => author.trim()).filter(Boolean)
      .map(author => (author === name ? { '@type': 'Person', '@id': personId, name } : { '@type': 'Person', name: author })),
    // The date of unpublished work only sets its place in the list
    datePublished: project.type === 'Work in progress' ? undefined : project.date,
    creativeWorkStatus: project.type === 'Work in progress' ? project.type : undefined,
    // Without notes such as "(accepted)"
    isPartOf: project.journal ? { '@type': 'Periodical', name: project.journal.replace(/\s*\(.*\)$/, '') } : undefined,
    description: plain(project.description) || undefined,
    abstract: plain(project.abstract) || undefined,
  };
}

function structuredData(path: string) {
  const page = { '@id': addressOf(path), url: addressOf(path), name: pageTitle(path, content), inLanguage: 'en' };
  const project = findOwnPage(path, content);
  let graph: object[];
  if (project) graph = [{ ...page, '@type': 'WebPage', mainEntity: describeWork(project) }, person];
  else if (path === '/research/') {
    const itemListElement = newestFirst.map((entry, index) => ({ '@type': 'ListItem', position: index + 1, item: describeWork(entry) }));
    graph = [{ ...page, '@type': 'CollectionPage', mainEntity: { '@type': 'ItemList', itemListElement } }, person];
  } else if (path === '/teaching/') graph = [{ ...page, '@type': 'WebPage', about: { '@id': personId } }, person];
  else graph = [{ ...page, '@type': 'ProfilePage', mainEntity: { '@id': personId } }, person];
  if (path === '/') graph.push({ '@type': 'WebSite', '@id': `${origin}/#website`, url: `${origin}/`, name, author: { '@id': personId } });
  return { '@context': 'https://schema.org', '@graph': graph };
}

function head(path: string) {
  const title = escape(pageTitle(path, content));
  const description = escape(describe(path));
  return `<title>${title}</title>
  <meta name="description" content="${description}" />
  <link rel="canonical" href="${addressOf(path)}" />
  <meta property="og:type" content="${path === '/' ? 'profile' : 'website'}" />
  <meta property="og:site_name" content="${name}" />
  <meta property="og:title" content="${title}" />
  <meta property="og:description" content="${description}" />
  <meta property="og:url" content="${addressOf(path)}" />
  <meta property="og:image" content="${addressOf(home.portrait)}" />
  <meta name="twitter:card" content="summary" />
  <script type="application/ld+json">${JSON.stringify(structuredData(path)).replace(/</g, '\\u003c')}</script>`;
}

/** One page: what goes into the head, and the page itself */
export function render(path: string) {
  const body = renderToString(
    <StrictMode>
      <StaticRouter location={path}>
        <App />
      </StaticRouter>
    </StrictMode>,
  );
  return { head: head(path), body };
}

/** Shown by GitHub Pages for every address that does not exist */
export function renderNotFound() {
  return { head: `<title>${pageTitle('/404/', content)}</title>\n  <meta name="robots" content="noindex" />`, body: render('/404/').body };
}

export function sitemap() {
  const entries = paths.map(path => `  <url><loc>${escape(addressOf(path))}</loc></url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join('\n')}\n</urlset>\n`;
}

export const robots = `# Search engines and AI agents are welcome here. A summary in plain text: ${origin}/llms.txt
User-agent: *
Allow: /

Sitemap: ${origin}/sitemap.xml
`;

/** A summary of the site for AI agents, see https://llmstxt.org */
export function llms() {
  const work = (type: Project['type']) => newestFirst.filter(project => project.type === type).map(project => {
    const source = [project.journal, type === 'Work in progress' ? '' : project.date?.slice(0, 4)].filter(Boolean).join(', ');
    const url = project.link.startsWith('/') ? addressOf(withSlash(project.link)) : project.link;
    const note = plain(project.description);
    return `- [${project.title}](${url}): ${project.authors}${source && ` (${source})`}${note && `. ${note}`}`;
  }).join('\n');
  const links = [['ETH profile', contact.profile], ['Google Scholar', contact.scholar], ['ORCID', contact.orcid], ['LinkedIn', contact.linkedin], ['GitHub', contact.github]];

  return `# ${name}

> ${role}. ${plain(home.intro)}

Research interests: ${home.interests.join(', ')}

${about.research.split(/\n\s*\n/).map(plain).join('\n\n')}

## Pages

${paths.slice(0, 5).map(path => `- [${pageTitle(path, content)}](${addressOf(path)}): ${describe(path)}`).join('\n')}

## Publications

${work('Publication')}

## Work in progress

${work('Work in progress')}

## Policy briefs

${work('Policy brief')}

## Profiles

${links.filter(([, url]) => url).map(([label, url]) => `- [${label}](${url})`).join('\n')}
`;
}
