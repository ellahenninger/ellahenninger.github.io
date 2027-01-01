import type { Content, Project } from './content/types';

/** Pages end with a slash, because that is the address GitHub Pages serves them at */
export function withSlash(path: string) {
  return path.endsWith('/') ? path : `${path}/`;
}

export function findOwnPage(path: string, content: Content): Project | undefined {
  return content.research.projects.find(project => project.link.startsWith('/') && withSlash(project.link) === withSlash(path));
}

const names: Record<string, string> = {
  '/about/': 'About',
  '/research/': 'Research',
  '/teaching/': 'Teaching',
  '/cv/': 'Curriculum Vitae',
};

/** Title for the browser tab and for search results */
export function pageTitle(path: string, content: Content) {
  if (path === '/') {
    return `Ella Henninger – ${content.home.role.split('\n').at(-1)}`;
  }
  const name = names[withSlash(path)] ?? findOwnPage(path, content)?.title ?? 'Page not found';
  return `${name} – Ella Henninger`;
}
