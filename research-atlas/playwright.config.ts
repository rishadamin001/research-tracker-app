import { defineConfig, devices } from '@playwright/test';

const port = process.env.ATLAS_TEST_PORT ?? '5174';
const offlinePreview = process.env.ATLAS_OFFLINE_PREVIEW === '1';
const baseURL = offlinePreview ? 'http://127.0.0.1:4173/' : process.env.ATLAS_LIVE_URL ?? `http://127.0.0.1:${port}/`;
export default defineConfig({
  testDir: './tests/e2e',
  workers: process.env.CI ? 2 : 1,
  use: { storageState: { cookies: [], origins: [{ origin: new URL(baseURL).origin, localStorage: [{name:'atlas-tutorial-activation-v1',value:'seen'},{name:'atlas-onboarding-v2',value:JSON.stringify({status:'skipped',step:0})}] }] }, baseURL, trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], launchOptions: {executablePath:process.env.ATLAS_CHROMIUM_PATH}, viewport: { width: 1440, height: 1000 } } },
    { name: 'mobile', use: { ...devices['Pixel 7'], launchOptions: {executablePath:process.env.ATLAS_CHROMIUM_PATH} } },
    ...(process.env.ATLAS_FIREFOX === '1' ? [{ name: 'firefox', use: { ...devices['Desktop Firefox'] } }] : []),
    ...(process.env.ATLAS_WEBKIT === '1' ? [{ name: 'webkit', use: { ...devices['Desktop Safari'] } }] : []),
  ],
  webServer: offlinePreview ? { command: 'npm run preview', url: baseURL, reuseExistingServer: false }
    : process.env.ATLAS_LIVE_URL ? undefined
    : { command: `npm run dev -- --port ${port}`, url: baseURL, reuseExistingServer: !process.env.CI, timeout: 120000 },
});
