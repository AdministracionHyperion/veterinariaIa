import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { afterEach, describe, expect, it } from 'vitest';

const SCRIPT_PATH = join(process.cwd(), 'scripts', 'verify-prod-build.mjs');
const PROJECT_ID = 'vethosia-production';
const LIVE_API = 'https://vetia-api-cwepwj6irq-uc.a.run.app';
const TAGGED_API = 'https://p19-ab8fe87---vetia-api-cwepwj6irq-uc.a.run.app';
const OLD_API = 'https://vetia-api-306398232425.us-central1.run.app';
const LIVE_API_FLAGS = {
  VITE_USE_API_HC: 'true',
  VITE_USE_API_IA: 'true',
  VITE_USE_API_DOCS: 'true',
  VITE_USE_API_CRUD: 'true',
};
const FIREBASE_WEB_API_KEY = `AIza${'A'.repeat(35)}`;
const FIREBASE_CONFIG = [
  `apiKey:"${FIREBASE_WEB_API_KEY}"`,
  'authDomain:"vethosia-production.firebaseapp.com"',
  `projectId:"${PROJECT_ID}"`,
  'storageBucket:"vethosia-production.firebasestorage.app"',
  'messagingSenderId:"306398232425"',
  'appId:"1:306398232425:web:3d5edaa1dda496e4f2c7f8"',
].join(',');

const tempDirs = [];

function bundleWith(apiUrl, extras = '', firebaseConfig = FIREBASE_CONFIG) {
  return `const projectId="${PROJECT_ID}";const firebase={${firebaseConfig}};const client={baseURL:"${apiUrl}"};${extras}`;
}

function runVerifier(bundle, env = {}) {
  const cwd = mkdtempSync(join(tmpdir(), 'vetia-verify-'));
  tempDirs.push(cwd);
  mkdirSync(join(cwd, 'dist'));
  writeFileSync(join(cwd, 'dist', 'index.js'), bundle);

  const childEnv = { ...process.env };
  delete childEnv.VETIA_BUILD_TARGET;
  Object.assign(childEnv, env);

  return spawnSync(process.execPath, [SCRIPT_PATH], {
    cwd,
    env: childEnv,
    encoding: 'utf8',
  });
}

afterEach(() => {
  while (tempDirs.length > 0) {
    rmSync(tempDirs.pop(), { recursive: true, force: true });
  }
});

describe('verify-prod-build', () => {
  it('acepta API principal en modo normal', () => {
    const result = runVerifier(bundleWith(LIVE_API), LIVE_API_FLAGS);

    expect(result.status).toBe(0);
    expect(result.stdout).toContain('OK (live)');
  });

  it('rechaza API tagged en modo normal', () => {
    const result = runVerifier(bundleWith(TAGGED_API));

    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain('missing allowed production API');
    expect(result.stderr).toContain('unexpected API URL');
  });

  it('acepta API tagged en modo preview explicito', () => {
    const result = runVerifier(bundleWith(TAGGED_API), { VETIA_BUILD_TARGET: 'preview' });

    expect(result.status).toBe(0);
    expect(result.stdout).toContain('OK (preview)');
  });

  it('rechaza API externa aunque preview este activo', () => {
    const result = runVerifier(bundleWith('https://api.example.com'), {
      VETIA_BUILD_TARGET: 'preview',
    });

    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain('unexpected API baseURL');
  });

  it('rechaza localhost aunque preview este activo', () => {
    const result = runVerifier(bundleWith('http://localhost:8081'), {
      VETIA_BUILD_TARGET: 'preview',
    });

    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain('blocked pattern found: localhost API baseURL');
  });

  it('rechaza API vieja aunque preview este activo', () => {
    const result = runVerifier(bundleWith(OLD_API), { VETIA_BUILD_TARGET: 'preview' });

    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain(`blocked token found: ${OLD_API}`);
  });

  it('rechaza preview si falta el proyecto Firebase esperado', () => {
    const firebaseConfigWithoutProject = FIREBASE_CONFIG.replace(
      `projectId:"${PROJECT_ID}"`,
      'projectId:"vetia-dd652"',
    );
    const result = runVerifier(
      `const firebase={${firebaseConfigWithoutProject}};const client={baseURL:"${TAGGED_API}"};`,
      {
        VETIA_BUILD_TARGET: 'preview',
      },
    );

    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain('missing Firebase projectId assignment');
  });

  it('rechaza build live si falta la config web de Firebase', () => {
    const result = runVerifier(bundleWith(LIVE_API, '', PROJECT_ID));

    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain('missing Firebase web API key');
    expect(result.stderr).toContain('missing Firebase authDomain');
    expect(result.stderr).toContain('missing Firebase appId');
  });

  it('conserva bloqueo de tokens prohibidos', () => {
    const result = runVerifier(bundleWith(LIVE_API, 'const key="fake-api-key";'));

    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain('blocked token found: fake-api-key');
  });
});
