import { expect, test, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

type VisualMode = 'capture' | 'check';

type RoleCase = {
  id: string;
  heading: RegExp;
};

type ViewportCase = {
  id: string;
  width: number;
  height: number;
};

const roles: RoleCase[] = [
  { id: 'veterinario', heading: /Centro cl.nico/i },
  { id: 'admin_veterinaria', heading: /Operaci.n de Cl.nica/i },
  { id: 'admin_entidad', heading: /Operaci.n multi-sede/i },
  { id: 'superadmin', heading: /Operaci.n Plataforma/i },
];

const viewports: ViewportCase[] = [
  { id: 'mobile-375', width: 375, height: 900 },
  { id: 'tablet-768', width: 768, height: 960 },
  { id: 'desktop-1440', width: 1440, height: 1000 },
];

const visualMode: VisualMode =
  process.env.ROLE_COMMAND_CENTER_VISUAL_MODE === 'capture' ? 'capture' : 'check';
const repoRoot = path.basename(process.cwd()) === 'frontend' ? path.dirname(process.cwd()) : process.cwd();
const screenshotDir = path.join(repoRoot, 'docs/design/screenshots/role-command-centers');
const fixedNowMs = Date.parse('2026-06-21T14:30:00.000Z');
const stableVisualCss = `
  *,
  *::before,
  *::after {
    animation-delay: 0s !important;
    animation-duration: 0s !important;
    caret-color: transparent !important;
    scroll-behavior: auto !important;
    transition-delay: 0s !important;
    transition-duration: 0s !important;
  }
`;

test.beforeAll(() => {
  if (visualMode === 'capture') fs.mkdirSync(screenshotDir, { recursive: true });
});

async function prepareStablePage(page: Page) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(
    `
      (() => {
        const fixedNow = ${fixedNowMs};
        const RealDate = Date;
        class FixedDate extends RealDate {
          constructor(...args) {
            if (args.length === 0) {
              super(fixedNow);
            } else {
              super(...args);
            }
          }
          static now() {
            return fixedNow;
          }
        }
        FixedDate.UTC = RealDate.UTC;
        FixedDate.parse = RealDate.parse;
        globalThis.Date = FixedDate;
      })();
    `,
  );
}

async function waitForStableVisualState(page: Page) {
  await page.addStyleTag({ content: stableVisualCss });
  await page.evaluate(async () => {
    if ('fonts' in document) await document.fonts.ready;
    await new Promise((resolve) => requestAnimationFrame(resolve));
    await new Promise((resolve) => requestAnimationFrame(resolve));
  });
}

for (const role of roles) {
  for (const viewport of viewports) {
    test(`${role.id} ${viewport.id}`, async ({ page }) => {
      const criticalConsole: string[] = [];
      page.on('console', (message) => {
        if (message.type() === 'error') criticalConsole.push(message.text());
      });
      page.on('pageerror', (error) => criticalConsole.push(error.message));

      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await prepareStablePage(page);
      await page.goto(`/e2e/visual-harness.html?role=${role.id}`);
      await page.waitForLoadState('networkidle');
      await waitForStableVisualState(page);

      const harness = page.getByTestId('role-command-center-visual-harness');
      await expect(harness).toBeVisible();
      await expect(harness).toHaveAttribute('data-role', role.id);
      await expect(page.getByText(role.heading).first()).toBeVisible();
      await expect(page.getByLabel(/Indicadores principales/i)).toBeVisible();
      await expect(page.locator('.premium-card, .metric-tile').first()).toBeVisible();

      const hasHorizontalOverflow = await page.evaluate(() => {
        const doc = document.documentElement;
        const body = document.body;
        return doc.scrollWidth > doc.clientWidth + 1 || body.scrollWidth > window.innerWidth + 1;
      });
      expect(hasHorizontalOverflow, `${role.id} ${viewport.id}: no debe tener scroll horizontal`).toBe(false);

      expect(criticalConsole, `${role.id} ${viewport.id}: consola sin errores criticos`).toEqual([]);

      const screenshotName = `${role.id}-${viewport.id}.png`;
      if (visualMode === 'capture') {
        await page.screenshot({
          path: path.join(screenshotDir, screenshotName),
          fullPage: true,
        });
        return;
      }

      await expect(page).toHaveScreenshot(screenshotName, { fullPage: true });
    });
  }
}
