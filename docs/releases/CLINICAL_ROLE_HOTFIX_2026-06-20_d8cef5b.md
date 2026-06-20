# Clinical role hotfix 2026-06-20 — d8cef5b

## Summary

- Branch: `codex/p18-release-prep-clean`
- Fix commit: `d8cef5b fix(frontend): harden clinical role experience`
- Previous production commit: `0fa8f15 feat(frontend): elevate admin premium experience`
- Scope: Veterinario, Admin Veterinaria, Admin Entidad (Superadmin untouched)
- Backend: **no changes** — Hosting-only rollout when deploy proceeds
- Hosting live URL: `https://vethosia-production.web.app`
- API live URL: `https://vetia-api-cwepwj6irq-uc.a.run.app`
- Preview channel target: `preprod-c5d73f0`

## What was fixed

1. **Notificaciones** — panel en portal `fixed` (z-index 9990), backdrop click-outside, cierre en navegación/Escape; navbar sin `overflow-x-clip`.
2. **Veterinario command center** — jerarquía Prioridad clínica / Operación diaria / Documentos controlados; microcopy con acentos.
3. **PDF / Email demo / WhatsApp** — rutas contextuales vía `clinicalDocuments.ts` y hub `/documentos?accion=...`; sin envíos reales.
4. **Consultas recientes** — nombres QA/hash humanizados (`clinicalLabels.ts`).
5. **Admin Veterinaria / Admin Entidad** — copy premium, responsive grids, protección demo `@vethosia.test` en Guardar/Invitar/Bloquear.
6. **Footer** — reemplazado “Privacidad (próximamente)” por enlace “Privacidad y datos”.

## Local validation (PASS)

- `frontend npm run typecheck`: PASS
- `frontend npm run build` + `verify-prod-build`: PASS (live API base)
- `frontend npm run test:run`: PASS — 78 suites / 339 tests
- `frontend npm run e2e -- --workers=1`: PASS — 13 passed / 31 skipped (visual-auth requiere credenciales E2E)

## Deploy status

**BLOCKED in agent session** — Firebase CLI credentials expired (`firebase login --reauth` required). gcloud also requires reauth for Cloud Run traffic inspection.

### Preview deploy (manual)

```powershell
# 1) Reautenticar
firebase login --reauth

# 2) Cargar config pública Firebase + flags prod (desde repo root)
$sdk = (firebase apps:sdkconfig WEB 1:306398232425:web:3d5edaa1dda496e4f2c7f8 --project vethosia-production --json | ConvertFrom-Json).result.sdkConfig
$env:VITE_FIREBASE_API_KEY = $sdk.apiKey
$env:VITE_FIREBASE_AUTH_DOMAIN = $sdk.authDomain
$env:VITE_FIREBASE_PROJECT_ID = $sdk.projectId
$env:VITE_FIREBASE_STORAGE_BUCKET = $sdk.storageBucket
$env:VITE_FIREBASE_MESSAGING_SENDER_ID = $sdk.messagingSenderId
$env:VITE_FIREBASE_APP_ID = $sdk.appId
$env:VITE_USE_FIREBASE_EMULATORS = 'false'
$env:VITE_API_BASE_URL = 'https://vetia-api-cwepwj6irq-uc.a.run.app'
$env:VITE_USE_API_HC = 'true'
$env:VITE_USE_API_IA = 'true'
$env:VITE_USE_API_DOCS = 'true'
$env:VITE_USE_API_CRUD = 'true'
$env:VITE_EMAIL_REAL_ENABLED = 'false'

cd frontend
npm run build
cd ..
firebase hosting:channel:deploy preprod-c5d73f0 --project vethosia-production --expires 7d

# 3) Smoke visual/auth contra preview
.\scripts\run-visual-auth.ps1 -BaseUrl "https://vethosia-production--preprod-c5d73f0-f4y8ulta.web.app"
```

### Live deploy (manual, after preview green)

```powershell
firebase deploy --only hosting --project vethosia-production
.\scripts\run-visual-auth.ps1 -BaseUrl "https://vethosia-production.web.app"
```

## Rollback

Hosting live rollback: usar release anterior en Firebase Hosting history (previo a este hotfix).

API: **sin cambios** — tráfico Cloud Run permanece en revisión live actual (`vetia-api-00053-jup` según rollout `0fa8f15`).

## Safe operations confirmed

- No push / no tag
- No backend deploy
- No secrets printed
- No claims / users / clinical data touched
- No Wompi / email real / WhatsApp API / jobs productivos
- Demo accounts protected by email heuristic only (`demoSession.ts`)

## Recommendation

Local gates green — **listo para preview + live Hosting** en cuanto se restaure auth Firebase. Re-ejecutar smoke visual/auth post-deploy obligatorio antes de demo comercial.
