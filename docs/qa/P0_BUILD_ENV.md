# P0 Build Env - perfil comercial controlado

Fecha: 2026-06-21
Rama: `codex/p0-close-gates-vethos-20260621`

## Resultado base

`npm run build --prefix frontend` sin variables comerciales fue rechazado por
`frontend/scripts/verify-prod-build.mjs` despues de compilar TypeScript/Vite. El rechazo es esperado:

- faltan `VITE_USE_API_HC=true`, `VITE_USE_API_IA=true`, `VITE_USE_API_DOCS=true`, `VITE_USE_API_CRUD=true`
- falta config web Firebase completa para `vethosia-production`
- no se debe producir un bundle comercial con flags legacy implicitos

## Perfil live permitido

Para un build comercial live, usar solo variables de entorno fuera de git:

```powershell
$env:VETIA_BUILD_TARGET = "live"
$env:VITE_API_BASE_URL = "https://vetia-api-cwepwj6irq-uc.a.run.app"
$env:VITE_USE_API_HC = "true"
$env:VITE_USE_API_IA = "true"
$env:VITE_USE_API_DOCS = "true"
$env:VITE_USE_API_CRUD = "true"
$env:VITE_USE_FIREBASE_EMULATORS = "false"
$env:VITE_FIREBASE_AUTH_DOMAIN = "vethosia-production.firebaseapp.com"
$env:VITE_FIREBASE_PROJECT_ID = "vethosia-production"
$env:VITE_FIREBASE_STORAGE_BUCKET = "vethosia-production.firebasestorage.app"
$env:VITE_FIREBASE_MESSAGING_SENDER_ID = "306398232425"
$env:VITE_FIREBASE_APP_ID = "1:306398232425:web:3d5edaa1dda496e4f2c7f8"
# VITE_FIREBASE_API_KEY se inyecta desde el entorno seguro del pipeline.
```

`VITE_FIREBASE_API_KEY` no se versiona. Para una verificacion local estatica sin deploy puede usarse un valor
sintetico generado en la terminal que cumpla el formato Firebase Web API Key, dejando constancia de que ese
bundle no es desplegable ni usable para login real.

## Perfil preview permitido

Para preview, `VETIA_BUILD_TARGET=preview` solo acepta un Cloud Run tagged URL de `vetia-api` con este patron:

```text
https://<tag>---vetia-api-cwepwj6irq-uc.a.run.app
```

No se permiten `localhost`, `127.0.0.1`, `api.vethosia.com`, ni el host Cloud Run antiguo
`https://vetia-api-306398232425.us-central1.run.app`.

## Reglas operativas

- No commitear `.env.local`, `.env.production.local` ni claves Firebase reales.
- No reemplazar `verify-prod-build.mjs` por un bypass para demo.
- No usar `VITE_USE_API_* = false` en un build comercial.
- Si el build pasa con clave sintetica local, solo prueba el pipeline estatico; no prueba autenticacion real.
