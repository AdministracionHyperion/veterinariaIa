import { defineConfig, devices } from '@playwright/test';

const VISUAL_PORT = 5176;
const VISUAL_BASE_URL = `http://127.0.0.1:${VISUAL_PORT}`;

export default defineConfig({
  testDir: './e2e',
  testMatch: ['role-command-centers.visual.spec.ts'],
  snapshotPathTemplate: '{testDir}/role-command-centers.visual.spec.ts-snapshots/{arg}{ext}',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: 'list',
  expect: {
    toHaveScreenshot: {
      animations: 'disabled',
      caret: 'hide',
      maxDiffPixelRatio: 0.01,
    },
  },
  use: {
    baseURL: VISUAL_BASE_URL,
    trace: 'on-first-retry',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `npm run dev -- --config vite.visual-harness.config.ts --port ${VISUAL_PORT} --strictPort --host 127.0.0.1`,
    url: VISUAL_BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: {
      VITE_USE_API_CRUD: 'true',
      VITE_USE_API_IA: 'true',
      VITE_USE_API_HC: 'true',
      VITE_USE_API_DOCS: 'true',
      VITE_USE_FIREBASE_EMULATORS: 'false',
      VITE_API_BASE_URL: '',
    },
  },
});
