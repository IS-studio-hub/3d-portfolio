import { defineConfig } from 'vite'
export default defineConfig({ base: './',
  // File events do not always arrive in this folder, so check for edits instead
  server: { watch: { usePolling: true, interval: 300 } },
  build: { chunkSizeWarningLimit: 4000 } })
