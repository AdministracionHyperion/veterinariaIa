import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

function loadProdApiDefault(mode: string) {
  if (mode !== 'production' || process.env.VITE_API_BASE_URL) return
  const examplePath = resolve(process.cwd(), '.env.production.example')
  if (!existsSync(examplePath)) return
  const apiLine = readFileSync(examplePath, 'utf8')
    .split(/\r?\n/)
    .find((line) => line.startsWith('VITE_API_BASE_URL='))
  const apiUrl = apiLine?.slice('VITE_API_BASE_URL='.length).trim()
  if (apiUrl) process.env.VITE_API_BASE_URL = apiUrl
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  loadProdApiDefault(mode)

  return {
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg'],
      manifest: {
        name: 'Vethos AI - Notas Clínicas Veterinarias',
        short_name: 'Vethos AI',
        description: 'Historias clínicas veterinarias con IA: graba, transcribe y estructura en SOAP.',
        theme_color: '#0f6e56',
        background_color: '#0a0f1a',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        scope: '/',
        lang: 'es',
        icons: [
          { src: '/icons/icon.svg', sizes: '192x192', type: 'image/svg+xml' },
          { src: '/icons/icon.svg', sizes: '512x512', type: 'image/svg+xml' },
          { src: '/icons/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        navigateFallback: '/index.html',
        runtimeCaching: [
          {
            // datos GET de la API: stale-while-revalidate para que la app abra offline
            urlPattern: ({ url }) => url.pathname.startsWith('/v1') && url.search === '',
            handler: 'NetworkFirst',
            options: {
              cacheName: 'vetia-api',
              networkTimeoutSeconds: 5,
              expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 },
            },
          },
        ],
      },
      devOptions: { enabled: false },
    }),
  ],
  server: {
    // Dev/E2E: mismo origen evita CORS cuando VITE_API_BASE_URL está vacío.
    proxy: {
      '/v1': {
        target: 'http://127.0.0.1:8081',
        changeOrigin: true,
      },
    },
  },
  }
})
