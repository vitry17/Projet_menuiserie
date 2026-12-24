import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  base: './',
  plugins: [react()],
  // Les données fictives sont dans docs/donnees, à côté du dossier web.
  server: { fs: { allow: ['..'] } },
  test: { environment: 'jsdom', globals: true },
})
