import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { cmsPages, sitePages } from './scripts/pages.ts'

const define = { __BUILT_ON__: JSON.stringify(new Date().toISOString().slice(0, 10)) }

// https://vite.dev/config/
export default defineConfig({
  base: '/',
  define,
  plugins: [react(), cmsPages(), sitePages(define)],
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
