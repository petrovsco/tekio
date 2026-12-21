import { defineConfig } from 'vitest/config'

// The API's, the reads' and the loaders' tests (RFC 0116: the web app's own
// tests moved with it to petrovsco/tekio.web). Nothing here needs a browser.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['test/**/*.test.ts'],
  },
})
