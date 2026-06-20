import { describe, expect, it } from 'vitest';
import { MAX_LOGO_BYTES, assertLogoFile, buildLogoStoragePath } from './logoStorage';

describe('logoStorage', () => {
  it('construye rutas por tipo de cuenta con extension normalizada', () => {
    const file = new File(['logo'], 'Mi Logo.JPEG', { type: 'image/jpeg' });

    expect(buildLogoStoragePath('entidades', 'entidad 1', file, 123)).toBe(
      'logos/entidades/entidad_1/123.jpg',
    );
  });

  it('acepta svg y rechaza archivos no imagen o muy grandes', () => {
    const svg = new File(['<svg />'], 'logo.svg', { type: 'image/svg+xml' });
    expect(buildLogoStoragePath('veterinarias', 'vet-1', svg, 456)).toBe('logos/veterinarias/vet-1/456.svg');
    expect(() => assertLogoFile(new File(['pdf'], 'x.pdf', { type: 'application/pdf' }))).toThrow(
      /imagen/i,
    );
    expect(() =>
      assertLogoFile(new File([new Uint8Array(MAX_LOGO_BYTES + 1)], 'x.png', { type: 'image/png' })),
    ).toThrow(/2 MB/i);
  });
});
