import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Relative asset paths, so the built site works from any folder of a static host.
  base: './',
  // A port of its own, failing loudly when taken, so the browser never reaches another project's server.
  server: { port: 5283, strictPort: true },
  preview: { port: 5284, strictPort: true },
  test: { include: ['src/**/*.test.ts'] },
})
