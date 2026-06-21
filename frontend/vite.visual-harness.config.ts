import path from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, type Plugin } from 'vite';

const rootDir = fileURLToPath(new URL('.', import.meta.url));
const mockDir = path.resolve(rootDir, 'e2e/visual-harness/mocks');

function normalize(value: string | undefined): string {
  return value ? value.replace(/\\/g, '/') : '';
}

function mock(file: string): string {
  return path.join(mockDir, file);
}

function visualHarnessMocks(): Plugin {
  return {
    name: 'vetia-role-command-centers-visual-harness-mocks',
    enforce: 'pre',
    resolveId(source, importer) {
      const from = normalize(importer);

      if (source === 'firebase/storage') return mock('firebase-storage.ts');

      if (
        source === '../auth/hooks' ||
        source === '../features/auth/hooks' ||
        source.endsWith('/features/auth/hooks')
      ) {
        return mock('auth-hooks.tsx');
      }

      if (
        source === '../../lib/apiClient' ||
        source === '../lib/apiClient' ||
        source === './apiClient' ||
        source.endsWith('/lib/apiClient')
      ) {
        return mock('api-client.ts');
      }

      if (
        source === '../../lib/firebase' ||
        source === '../lib/firebase' ||
        source === './firebase' ||
        source.endsWith('/lib/firebase')
      ) {
        return mock('firebase.ts');
      }

      if (source === './api' && from.endsWith('/src/features/pacientes/hooks.ts')) {
        return mock('pacientes-api.ts');
      }

      if (source === './data' && from.endsWith('/src/features/consultas/hooks.ts')) {
        return mock('consultas-data.ts');
      }

      return null;
    },
  };
}

export default defineConfig({
  plugins: [visualHarnessMocks(), react(), tailwindcss()],
  server: {
    host: '127.0.0.1',
  },
});
