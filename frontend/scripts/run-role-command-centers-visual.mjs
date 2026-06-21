import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const validModes = new Set(['check', 'update', 'capture']);
const mode = process.argv[2] ?? 'check';

if (!validModes.has(mode)) {
  console.error(`[role-command-centers-visual] Unsupported mode: ${mode}`);
  process.exit(1);
}

const frontendRoot = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const playwrightBin = path.join(
  frontendRoot,
  'node_modules',
  '.bin',
  process.platform === 'win32' ? 'playwright.cmd' : 'playwright',
);

if (!existsSync(playwrightBin)) {
  console.error('[role-command-centers-visual] Playwright binary not found. Run npm ci in frontend/.');
  process.exit(1);
}

const args = ['test', '--config=playwright.role-command-centers.config.ts'];
if (mode === 'update') args.push('--update-snapshots');

const env = {
  ...process.env,
  ROLE_COMMAND_CENTER_VISUAL_MODE: mode === 'capture' ? 'capture' : 'check',
};

const result = spawnSync(playwrightBin, args, {
  cwd: frontendRoot,
  env,
  shell: process.platform === 'win32',
  stdio: 'inherit',
});

if (result.error) {
  console.error(`[role-command-centers-visual] ${result.error.message}`);
}

process.exit(result.status ?? 1);
