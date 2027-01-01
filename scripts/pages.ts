import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import react from '@vitejs/plugin-react';
import { build } from 'vite';
import type { Plugin } from 'vite';
import { sectionKeys } from '../src/content/schema.ts';

/** Gives every page of the CMS its own address, such as /admin/research/. GitHub Pages needs a file for each. */
export function cmsPages(): Plugin {
  const pages: string[] = [...sectionKeys, 'settings'];
  return {
    name: 'cms-pages',
    configureServer(server) {
      server.middlewares.use((request, _response, next) => {
        const [, page, query = ''] = request.url?.match(/^\/admin\/([a-z]+)\/?(\?.*)?$/) ?? [];
        if (pages.includes(page)) request.url = `/admin/${query}`;
        next();
      });
    },
    writeBundle({ dir }) {
      for (const page of pages) cpSync(join(dir!, 'admin/index.html'), join(dir!, 'admin', page, 'index.html'));
    },
  };
}

interface Page {
  head: string;
  body: string;
}

/** What src/prerender.tsx offers */
interface Site {
  paths: string[];
  render: (path: string) => Page;
  renderNotFound: () => Page;
  sitemap: () => string;
  robots: string;
  llms: () => string;
}

/** Writes every page of the site as complete HTML, and the files that help others to find it */
export function sitePages(define: Record<string, string>): Plugin {
  return {
    name: 'site-pages',
    apply: 'build',
    async writeBundle({ dir }) {
      const temporary = 'node_modules/.prerender';
      await build({
        configFile: false,
        logLevel: 'warn',
        define,
        plugins: [react()],
        build: { ssr: 'src/prerender.tsx', outDir: temporary, emptyOutDir: true, copyPublicDir: false },
      });
      const site: Site = await import(`${pathToFileURL(join(temporary, 'prerender.js')).href}?${Date.now()}`);
      rmSync(temporary, { recursive: true });

      const template = readFileSync(join(dir!, 'index.html'), 'utf8');
      const write = (path: string, text: string) => {
        mkdirSync(dirname(join(dir!, path)), { recursive: true });
        writeFileSync(join(dir!, path), text);
      };
      const writePage = (path: string, { head, body }: Page) => {
        // As functions, so that "$" in a text has no special meaning
        const page = template.replace(/<title>.*<\/title>/, () => head).replace('<div id="root"></div>', () => body);
        if (!page.includes(head) || !page.includes(body)) throw new Error(`${path} could not be written: index.html has changed`);
        write(path, page);
      };
      for (const path of site.paths) {
        const { head, body } = site.render(path);
        writePage(`${path.slice(1)}index.html`, { head, body: `<div id="root" data-page="${path}">${body}</div>` });
      }
      // The browser draws this one itself, because it depends on the address. Drawing it twice would flicker.
      const { head, body } = site.renderNotFound();
      writePage('404.html', { head, body: `<div id="root"></div><noscript>${body}</noscript>` });
      write('sitemap.xml', site.sitemap());
      write('robots.txt', site.robots);
      write('llms.txt', site.llms());
    },
  };
}
