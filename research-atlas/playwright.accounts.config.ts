import { defineConfig, devices } from '@playwright/test';
const origin = 'http://127.0.0.1:5814';
export default defineConfig({
  testDir: './tests/accounts',
  outputDir: 'test-results-accounts',
  workers: 1,
  timeout: 60000,
  use: {
    baseURL: origin,
    storageState: {
      cookies: [],
      origins: [
        { origin, localStorage: [{ name: 'atlas-tutorial-activation-v1', value: 'seen' }, { name: 'atlas-onboarding-v2', value: '{"status":"skipped","step":0}' }] },
      ],
    },
    launchOptions: { executablePath: process.env.ATLAS_CHROMIUM_PATH },
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: 'node --import tsx backend/tests/browser-fixture.ts',
    url: origin,
    timeout: 120000,
    reuseExistingServer: false,
  },
});
