import { afterEach, describe, expect, it, vi } from 'vitest';
import { getFeatureFlags } from './featureFlags';

afterEach(() => vi.unstubAllEnvs());

describe('getFeatureFlags', () => {
  it('usa /v1 por defecto para flujos funcionales', () => {
    expect(getFeatureFlags()).toEqual({
      useApiHC: true,
      useApiIA: true,
      useApiDocs: true,
      useApiCRUD: true,
      emailRealEnabled: false,
    });
  });

  it('ignora intentos de apagar /v1 si no hay permiso legacy explicito', () => {
    vi.stubEnv('VITE_USE_API_HC', 'false');
    vi.stubEnv('VITE_USE_API_DOCS', 'off');
    vi.stubEnv('VITE_USE_API_CRUD', '0');

    const f = getFeatureFlags();
    expect(f.useApiHC).toBe(true);
    expect(f.useApiDocs).toBe(true);
    expect(f.useApiCRUD).toBe(true);
  });

  it('permite legacy solo fuera de produccion y con VITE_ALLOW_LEGACY_FIREBASE=true', () => {
    vi.stubEnv('VITE_ALLOW_LEGACY_FIREBASE', 'true');
    vi.stubEnv('VITE_USE_API_HC', 'false');
    vi.stubEnv('VITE_USE_API_DOCS', 'false');
    vi.stubEnv('VITE_USE_API_CRUD', 'false');

    const f = getFeatureFlags();
    expect(f.useApiHC).toBe(false);
    expect(f.useApiDocs).toBe(false);
    expect(f.useApiCRUD).toBe(false);
    expect(f.useApiIA).toBe(true);
  });

  it('produccion no puede reactivar fallback legacy', () => {
    vi.stubEnv('MODE', 'production');
    vi.stubEnv('VITE_ALLOW_LEGACY_FIREBASE', 'true');
    vi.stubEnv('VITE_USE_API_HC', 'false');
    vi.stubEnv('VITE_USE_API_DOCS', 'false');
    vi.stubEnv('VITE_USE_API_CRUD', 'false');

    const f = getFeatureFlags();
    expect(f.useApiHC).toBe(true);
    expect(f.useApiDocs).toBe(true);
    expect(f.useApiCRUD).toBe(true);
  });

  it('mantiene email real apagado por defecto y reconoce activacion explicita', () => {
    expect(getFeatureFlags().emailRealEnabled).toBe(false);
    vi.stubEnv('VITE_EMAIL_REAL_ENABLED', 'yes');
    expect(getFeatureFlags().emailRealEnabled).toBe(true);
  });
});
