import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  workers: 4,
  // Generous, so a busy computer is not taken for a fault: under double load a page came after 6 s. No AC sets a time.
  timeout: 90_000,
  expect: { timeout: 15_000 },
  // The installed Chrome, with an empty temporary profile: nothing extra to download.
  use: { channel: 'chrome', locale: 'tg', trace: 'retain-on-failure', serviceWorkers: 'block', actionTimeout: 15_000, baseURL: 'http://localhost:3100', viewport: { width: 390, height: 844 } },
  projects: [
    { name: 'first', testMatch: '*.first.ts' },
    { name: 'all', testMatch: '*.spec.ts', dependencies: ['first'] },
  ],
  webServer: [
    { command: 'node src/tools/e2e-api.mjs', port: 3101, timeout: 120_000, reuseExistingServer: false },
    // The built site, as it runs for people; `next dev` builds each page while a test waits for it.
    { command: 'npm run build -w @farmoish/web && npm run start -w @farmoish/web -- -p 3100', url: 'http://localhost:3100', timeout: 180_000, reuseExistingServer: false, env: { API_URL: 'http://127.0.0.1:3101', MAP_TILES_URL: 'http://localhost:3100/test-tiles/{z}/{x}/{y}.png' } },
  ],
});
