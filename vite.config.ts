import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  base: '/',
  plugins: [react()],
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
