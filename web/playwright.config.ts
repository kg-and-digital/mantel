import { defineConfig, devices } from '@playwright/test'

// Runs against a throwaway PocketBase (see e2e/server.ts), never your dev data.
// Uses Playwright's headless Chromium (install once: npx playwright install chromium-headless-shell).
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:8099',
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: 'node e2e/server.ts',
    url: 'http://127.0.0.1:8100',
    reuseExistingServer: false,
    timeout: 120_000,
    stdout: 'pipe',
  },
})
