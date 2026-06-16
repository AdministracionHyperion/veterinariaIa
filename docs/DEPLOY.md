# Deploy y observabilidad (Vethosia)

> Proyecto prod: **`vethosia-production`** (GCP/Firebase nuevo). Checklist completo, variables y bootstrap:
> [VETHOSIA_PROD.md](./VETHOSIA_PROD.md). El ID `vetia-dd652` quedó obsoleto.

## Entornos

| Entorno | Infra | Proyecto |
|---------|-------|----------|
| `dev` | Emuladores locales | `vethosia-production` (solo label; no toca nube) |
| `test` | CI + Firebase Emulator Suite | `vethosia-production` |
| `prod` | Cloud Run + Firebase Hosting | `vethosia-production` (GCP real) |

La selección de proveedores y secretos es por variable de entorno; nada hardcodeado en código.

## API → Cloud Run

```bash
cd api
gcloud builds submit --tag gcr.io/vethosia-production/vethosia-api --project vethosia-production
gcloud run deploy vethosia-api \
  --image gcr.io/vethosia-production/vethosia-api \
  --region us-central1 \
  --project vethosia-production \
  --allow-unauthenticated \
  --set-env-vars NODE_ENV=production,LLM_PROVIDER=anthropic,STT_PROVIDER=openai,QUEUE_DRIVER=cloudtasks,CORS_ORIGIN=https://vethosia.com,https://www.vethosia.com,FIREBASE_PROJECT_ID=vethosia-production,GCLOUD_PROJECT=vethosia-production,STORAGE_BUCKET=vethosia-production.firebasestorage.app,IA_WORKER_URL=https://api.vethosia.com/v1/ia/procesar \
  --set-secrets ANTHROPIC_API_KEY=ANTHROPIC_API_KEY:latest,OPENAI_API_KEY=OPENAI_API_KEY:latest,GEMINI_API_KEY=GEMINI_API_KEY:latest,IA_WORKER_SECRET=IA_WORKER_SECRET:latest,WOMPI_EVENTS_SECRET=WOMPI_EVENTS_SECRET:latest,WOMPI_PRIVATE_KEY=WOMPI_PRIVATE_KEY:latest
```

- Secretos en **Secret Manager** (nunca `.env` plano en prod).
- `CORS_ORIGIN` cerrado por defecto: si no se setea en prod, no se abre CORS a nadie.

## Cola IA (Cloud Tasks)

```bash
gcloud tasks queues create vetia-ia --location us-central1 --project vethosia-production
```

El `WorkerGuard` es **fail-closed**: en prod sin `IA_WORKER_SECRET` ni OIDC, rechaza (401).

## Frontend → Firebase Hosting

Build con `VITE_*` de prod (ver [VETHOSIA_PROD.md](./VETHOSIA_PROD.md)), luego:

```bash
cd frontend && npm run build
firebase deploy --only hosting --project vethosia-production
```

## Reglas e índices

```bash
firebase deploy --only firestore:rules,firestore:indexes,storage --project vethosia-production
```

## Smoke test post-deploy

```bash
cd api && SMOKE_BASE_URL=https://api.vethosia.com npm run smoke
```

## Observabilidad

- Logs estructurados de NestJS (`Logger`) → Cloud Logging.
- Health: `GET /v1/health` (liveness, `@Public`).
- Métricas: `GET /v1/metricas`. Auditoría: `GET /v1/auditoria`.

## Backups

- Firestore: exportaciones programadas (`gcloud firestore export gs://<bucket>-backups`) vía Cloud Scheduler.
- Recuperación: `gcloud firestore import gs://<bucket>-backups/<timestamp>`.
