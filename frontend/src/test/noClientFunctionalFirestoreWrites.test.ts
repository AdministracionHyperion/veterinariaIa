import { describe, expect, it } from 'vitest';

const sourceModules = import.meta.glob('../**/*.{ts,tsx}', {
  eager: true,
  import: 'default',
  query: '?raw',
}) as Record<string, string>;

describe('frontend production data paths', () => {
  it('no reintroduce functional Firestore writes or callable Cloud Functions', () => {
    const forbidden = [
      { pattern: /from\s+['"]firebase\/functions['"]/, label: 'firebase/functions import' },
      { pattern: /\bhttpsCallable\b/, label: 'httpsCallable' },
      { pattern: /\bgenerarNumeroHC\b/, label: 'generarNumeroHC legacy HC flow' },
      { pattern: /\/v1\/consultas\/[^`'"]+\/hc\b|\/consultas\/[^`'"]+\/hc\b/, label: 'pre-approve HC endpoint' },
      { pattern: /\b(addDoc|updateDoc|deleteDoc|setDoc)\b/, label: 'client Firestore write' },
    ];

    const violations = Object.entries(sourceModules).flatMap(([filePath, source]) => {
      if (/\.(test|spec)\.(ts|tsx)$/.test(filePath)) return [];
      return forbidden
        .filter(({ pattern }) => pattern.test(source))
        .map(({ label }) => `${filePath.replace('../', 'src/')}: ${label}`);
    });

    expect(violations).toEqual([]);
  });
});
