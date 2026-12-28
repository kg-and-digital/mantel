import { defineConfig } from 'vitest/config'

// Integration tests against a throwaway PocketBase instance.
export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    testTimeout: 20_000,
    hookTimeout: 30_000,
  },
})
