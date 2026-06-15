# Deploy y observabilidad (VetIA)

## Entornos
Separados por proyecto/targets (PDF §10): `dev` (emuladores locales), `test` (CI con Firebase
Emulator Suite) y `prod` (Cloud Run + Firebase del proyecto `vetia-dd652`). La selección de
proveedores y secretos es por variable de entorno; nada hardcodeado.

## API → Cloud Run
```bash
cd api
# build de imagen (multi-stage)
gcloud builds submit --tag gcr.io/vetia-dd652/vetia-api
# deploy (PORT lo inyecta Cloud Run; escuchamos 0.0.0.0)
gcloud run deploy vetia-api \
  --image gcr.io/vetia-dd652/vetia-api \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars NODE_ENV=production,LLM_PROVIDER=anthropic,STT_PROVIDER=openai,QUEUE_DRIVER=cloudtasks,CORS_ORIGIN=https://<frontend-host> \
  --set-secrets ANTHROPIC_API_KEY=ANTHROPIC_API_KEY:latest,OPENAI_API_KEY=OPENAI_API_KEY:latest,GEMINI_API_KEY=GEMINI_API_KEY:latest,IA_WORKER_SECRET=IA_WORKER_SECRET:latest,WOMPI_EVENTS_SECRET=WOMPI_EVENTS_SECRET:latest,WOMPI_PRIVATE_KEY=WOMPI_PRIVATE_KEY:latest
```
- Secretos en **Secret Manager** (nunca `.env` plano en prod).
- `CORS_ORIGIN` cerrado por defecto: si no se setea en prod, no se abre CORS a nadie.

## Cola IA (Cloud Tasks)
```bash
gcloud tasks queues create vetia-ia --location us-central1
# IA_WORKER_URL = https://<run-url>/v1/ia/procesar
# Autenticación del worker: IA_WORKER_SECRET (header x-worker-secret) y/o OIDC (CLOUD_TASKS_INVOKER_SA).
```
El `WorkerGuard` es **fail-closed**: en prod sin `IA_WORKER_SECRET` ni OIDC, rechaza (401).

## Frontend → Firebase Hosting
```bash
cd frontend && npm run build
firebase deploy --only hosting --project vetia-dd652
```
PWA: `vite-plugin-pwa` genera `sw.js` + `manifest.webmanifest` en el build (instalable, offline shell).

## Reglas e índices
```bash
firebase deploy --only firestore:rules,firestore:indexes,storage --project vetia-dd652
```

## Smoke test post-deploy
```bash
cd api && SMOKE_BASE_URL=https://<run-url> npm run smoke   # GET /v1/health == 200
```

## Observabilidad
- Logs estructurados de NestJS (`Logger`) → Cloud Logging.
- Health: `GET /v1/health` (liveness, `@Public`).
- Métricas de negocio: `GET /v1/metricas` (por rol). Auditoría: `GET /v1/auditoria` (retención ≥ 12m).

## Backups
- Firestore: exportaciones programadas (`gcloud firestore export gs://<bucket>-backups`) vía Cloud Scheduler.
- Recuperación: `gcloud firestore import gs://<bucket>-backups/<timestamp>`.
