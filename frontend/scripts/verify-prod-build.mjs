/**
 * Falla el build de producción si el bundle no apunta a vethosia-production.
 * Evita redeploys con perfil de emulador (fake-api-key / vetia-dd652).
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const DIST_ASSETS = join(process.cwd(), 'dist', 'assets');
const PROJECT_ID = 'vethosia-production';
const PROHIBIDOS = ['vetia-dd652', 'fake-api-key'];

const jsFiles = readdirSync(DIST_ASSETS).filter((f) => f.endsWith('.js'));
if (jsFiles.length === 0) {
  console.error('[verify-prod-build] No hay JS en dist/assets.');
  process.exit(1);
}

const bundle = jsFiles.map((f) => readFileSync(join(DIST_ASSETS, f), 'utf8')).join('\n');

if (!bundle.includes(PROJECT_ID)) {
  console.error(`[verify-prod-build] Falta projectId "${PROJECT_ID}" en el bundle.`);
  process.exit(1);
}

for (const token of PROHIBIDOS) {
  if (bundle.includes(token)) {
    console.error(`[verify-prod-build] Token prohibido en bundle: ${token}`);
    process.exit(1);
  }
}

console.log('[verify-prod-build] OK — Firebase apunta a vethosia-production.');
