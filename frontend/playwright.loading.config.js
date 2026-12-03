import { defineConfig, devices } from '@playwright/test';

// Visual startup regression only: no legacy backend, databases or cloud services.
export default defineConfig({
  testDir: './e2e',
  testMatch: 'loading-screen.spec.js',
  fullyParallel: false,
  workers: 1,
  timeout: 30_000,
  use: {
    baseURL: 'http://127.0.0.1:4185',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4185 --strictPort',
    url: 'http://127.0.0.1:4185',
    reuseExistingServer: false,
  },
  projects: [
    { name: 'loading-desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'loading-mobile', use: { ...devices['iPhone 13'], defaultBrowserType: 'chromium' } },
  ],
});
