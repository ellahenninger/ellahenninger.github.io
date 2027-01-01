import { cpSync } from 'node:fs'
import { join } from 'node:path'
import { defineConfig } from 'vite'
import type { Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { sectionKeys } from './src/content/schema.ts'

/** Gives every page of the CMS its own address, such as /admin/research/. GitHub Pages needs a file for each. */
function cmsPages(): Plugin {
  const pages: string[] = [...sectionKeys, 'settings']
  return {
    name: 'cms-pages',
    configureServer(server) {
      server.middlewares.use((request, _response, next) => {
        const [, page, query = ''] = request.url?.match(/^\/admin\/([a-z]+)\/?(\?.*)?$/) ?? []
        if (pages.includes(page)) request.url = `/admin/${query}`
        next()
      })
    },
    writeBundle({ dir }) {
      for (const page of pages) cpSync(join(dir!, 'admin/index.html'), join(dir!, 'admin', page, 'index.html'))
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  base: '/',
  plugins: [react(), cmsPages()],
  build: {
    // The CMS loads Firebase, about 500 kB. Visitors of the site never download it.
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      input: {
        main: 'index.html',
        admin: 'admin/index.html',
        preview: 'admin/preview.html',
      },
    },
  },
})
