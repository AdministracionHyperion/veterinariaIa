import { defineConfig, devices } from '@playwright/test';

// Config de Playwright para los e2e. Levanta el dev server de Vite y corre los
// specs de la carpeta e2e/. OJO: en este entorno los navegadores pueden no estar
// instalados (correr `npm run e2e:install` antes). Ver e2e/README.
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'on-first-retry',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5173',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
