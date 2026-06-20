# Guia completa de despliegue de VetIA / Vethos AI

Esta guia esta pensada para entregar el proyecto a otra persona y que pueda desplegarlo sin tener
que preguntar por pasos faltantes. Cubre produccion actual (`vethosia-production`) y el caso de
crear un proyecto nuevo.

## 1. Que se despliega

El proyecto tiene tres piezas:

| Pieza | Carpeta | Runtime | Destino |
|---|---|---|---|
| Frontend | `frontend/` | React 19 + Vite + PWA | Firebase Hosting |
| API | `api/` | NestJS 10 / Node 20 | Cloud Run |
| Functions legacy | `functions/` | Firebase Functions v1 / Node 20 | Cloud Functions, solo si se usan rutas legacy |

Regla critica: el frontend productivo debe hablar solo con la API `/v1`. No debe tener claves de IA
ni provider keys en variables `VITE_*`.

## 2. Estado productivo actual

| Recurso | Valor actual |
|---|---|
| Proyecto GCP/Firebase | `vethosia-production` |
| Region principal | `us-central1` |
| Firebase Hosting | `https://vethosia-production.web.app` |
| API Cloud Run | `https://vetia-api-cwepwj6irq-uc.a.run.app` |
| Servicio Cloud Run | `vetia-api` |
| Artifact Registry | `us-central1-docker.pkg.dev/vethosia-production/vethosia-api/vetia-api` |
| Firestore | `(default)`, `us-central1` |
| Storage bucket | `vethosia-production.firebasestorage.app` |
| Cloud Tasks queue | `vetia-ia` |
| Firebase Web App ID | `1:306398232425:web:3d5edaa1dda496e4f2c7f8` |
| Messaging sender ID | `306398232425` |

Si se usa otro proyecto, reemplazar esos valores en los comandos, en `.firebaserc`, en
`frontend/.env.production.local` y en `frontend/scripts/verify-prod-build.mjs`.

## 3. Requisitos de la maquina que despliega

Instalar:

- Node.js 20 LTS.
- npm incluido con Node.
- Java JDK 21 o superior si se usan emuladores Firebase.
- Firebase CLI: `npm install -g firebase-tools`.
- Google Cloud CLI: `gcloud`.
- Git.
- Acceso al proyecto GCP con permisos suficientes.

Permisos minimos recomendados para quien despliega:

- Firebase Admin o Owner del proyecto.
- Cloud Run Admin.
- Artifact Registry Writer.
- Cloud Build Editor.
- Secret Manager Admin o Secret Manager Secret Accessor + permiso para crear versiones.
- Service Account Admin, solo si va a crear/configurar service accounts.
- Cloud Tasks Admin.
- Firebase Hosting Admin.
- Datastore/Firestore Owner para reglas, indices y bootstrap.

Validar sesion:

```powershell
gcloud auth login
gcloud auth application-default login
gcloud config set project vethosia-production
firebase login
firebase use vethosia-production
```

Verificar:

```powershell
gcloud config get-value project
firebase projects:list
```

## 4. Preparar el repositorio

Clonar e instalar dependencias desde los lockfiles:

```powershell
git clone <URL_DEL_REPO>
cd veterinariaIa

cd api
npm ci

cd ..\frontend
npm ci

cd ..\functions
npm ci

cd ..
```

No reutilizar `node_modules` copiados desde otra maquina. Si hay errores raros de Vite/Rolldown,
limpiar e instalar de nuevo:

```powershell
cd frontend
Remove-Item -Recurse -Force node_modules
npm ci
```

## 5. Validacion local antes de produccion

Comandos recomendados antes de desplegar:

```powershell
cd api
npm run typecheck
npm run lint
npm run build
npm run test:unit

cd ..\frontend
npm run lint
npm run typecheck
npm run test:run

cd ..\functions
node --check index.js
node --check email.js
```

Si hay que probar integracion con emuladores:

```powershell
firebase emulators:start --only firestore,auth,storage --project vethosia-production
```

En otra terminal:

```powershell
cd api
$env:FIRESTORE_EMULATOR_HOST="127.0.0.1:8080"
$env:FIREBASE_AUTH_EMULATOR_HOST="127.0.0.1:9099"
$env:STORAGE_EMULATOR_HOST="http://127.0.0.1:9199"
$env:GCLOUD_PROJECT="vethosia-production"
npm run test:rules
npm run test:integration
```

## 6. Crear infraestructura desde cero

Saltar esta seccion si se usara el proyecto actual `vethosia-production`.

### 6.1 Crear proyecto y habilitar billing

1. Crear proyecto GCP.
2. Activar billing.
3. Vincular Firebase al proyecto.
4. Crear Web App Firebase.
5. Habilitar Auth Email/Password.
6. Crear Firestore `(default)` en `us-central1`.
7. Crear Storage bucket.
8. Crear Firebase Hosting site.

Habilitar APIs:

```powershell
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com secretmanager.googleapis.com cloudtasks.googleapis.com iamcredentials.googleapis.com --project vethosia-production
```

Crear Artifact Registry:

```powershell
gcloud artifacts repositories create vethosia-api --repository-format=docker --location=us-central1 --project=vethosia-production
```

Crear cola de Cloud Tasks:

```powershell
gcloud tasks queues create vetia-ia --location=us-central1 --project=vethosia-production
```

Crear service account de la API:

```powershell
gcloud iam service-accounts create vetia-api-sa --display-name="VetIA API Cloud Run" --project=vethosia-production
```

Asignar permisos al service account:

```powershell
$SA="vetia-api-sa@vethosia-production.iam.gserviceaccount.com"
gcloud projects add-iam-policy-binding vethosia-production --member="serviceAccount:$SA" --role="roles/datastore.user"
gcloud projects add-iam-policy-binding vethosia-production --member="serviceAccount:$SA" --role="roles/firebaseauth.admin"
gcloud projects add-iam-policy-binding vethosia-production --member="serviceAccount:$SA" --role="roles/storage.objectAdmin"
gcloud projects add-iam-policy-binding vethosia-production --member="serviceAccount:$SA" --role="roles/cloudtasks.enqueuer"
gcloud projects add-iam-policy-binding vethosia-production --member="serviceAccount:$SA" --role="roles/secretmanager.secretAccessor"
gcloud iam service-accounts add-iam-policy-binding $SA --member="serviceAccount:$SA" --role="roles/iam.serviceAccountTokenCreator" --project=vethosia-production
```

## 7. Secrets de produccion

Los secrets van en Secret Manager, no en `.env` ni en Git.

Secrets minimos para produccion:

| Secret | Obligatorio | Uso |
|---|---:|---|
| `ANTHROPIC_API_KEY` | si `LLM_PROVIDER=anthropic` | SOAP/LLM primario |
| `OPENAI_API_KEY` | si `STT_PROVIDER=openai` | Transcripcion |
| `GEMINI_API_KEY` | si se usa Gemini/fallback | IA fallback |
| `IA_WORKER_SECRET` | si `QUEUE_DRIVER=cloudtasks` | Protege worker `/v1/ia/procesar` |
| `INVITE_SECRET` | si `NODE_ENV=production` | Firma invitaciones, min 32 chars, recomendado 48+ |
| `SENDGRID_API_KEY` | si email real por SendGrid | Email |
| `EMAIL_PASS` | si email real por SMTP | Email |
| `WOMPI_PRIVATE_KEY` | cuando pagos reales esten activos | Pagos |
| `WOMPI_EVENTS_SECRET` | cuando webhooks Wompi esten activos | Pagos |
| `WOMPI_INTEGRITY_SECRET` | cuando checkout Wompi este activo | Pagos |

Crear o actualizar secrets:

```powershell
echo "<valor>" | gcloud secrets create ANTHROPIC_API_KEY --data-file=- --project=vethosia-production
echo "<valor>" | gcloud secrets create OPENAI_API_KEY --data-file=- --project=vethosia-production
echo "<valor>" | gcloud secrets create GEMINI_API_KEY --data-file=- --project=vethosia-production
echo "<valor_largo_aleatorio>" | gcloud secrets create IA_WORKER_SECRET --data-file=- --project=vethosia-production
echo "<valor_largo_aleatorio>" | gcloud secrets create INVITE_SECRET --data-file=- --project=vethosia-production
```

Si el secret ya existe, agregar una version:

```powershell
echo "<nuevo_valor>" | gcloud secrets versions add IA_WORKER_SECRET --data-file=- --project=vethosia-production
```

Validar existencia sin imprimir valores:

```powershell
gcloud secrets list --project=vethosia-production
```

## 8. Desplegar reglas, indices y storage

Desde la raiz del repo:

```powershell
firebase deploy --only firestore:rules,firestore:indexes,storage --project vethosia-production
```

Esto despliega:

- `firestore.rules`
- `firestore.indexes.json`
- `storage.rules`

No despliega frontend ni funciones.

## 9. Desplegar API a Cloud Run

### 9.1 Build de imagen

Desde la raiz:

```powershell
$SHA = git rev-parse --short HEAD
$IMAGE = "us-central1-docker.pkg.dev/vethosia-production/vethosia-api/vetia-api:$SHA"
gcloud builds submit api --tag $IMAGE --project vethosia-production
```

### 9.2 Deploy del servicio

Usar el service account dedicado:

```powershell
$PROJECT="vethosia-production"
$REGION="us-central1"
$SERVICE="vetia-api"
$SA="vetia-api-sa@vethosia-production.iam.gserviceaccount.com"
$API_URL="https://vetia-api-cwepwj6irq-uc.a.run.app"
```

Crear un archivo temporal de variables no secretas. No meter claves de proveedor ni tokens en este
archivo:

```powershell
$ENV_FILE="$env:TEMP\vetia-api-prod.env.yaml"
@"
NODE_ENV: production
API_PREFIX: v1
PORT: "8080"
FIREBASE_PROJECT_ID: vethosia-production
GCLOUD_PROJECT: vethosia-production
STORAGE_BUCKET: vethosia-production.firebasestorage.app
QUEUE_DRIVER: cloudtasks
CLOUD_TASKS_LOCATION: us-central1
CLOUD_TASKS_QUEUE: vetia-ia
IA_WORKER_URL: https://vetia-api-cwepwj6irq-uc.a.run.app/v1/ia/procesar
STT_PROVIDER: openai
LLM_PROVIDER: anthropic
IA_MOCK: "false"
EMAIL_MOCK: "false"
CORS_ORIGIN: https://vethosia-production.web.app,https://vethosia-production.firebaseapp.com
"@ | Set-Content -Path $ENV_FILE -Encoding UTF8
```

Para un proyecto nuevo donde todavia no se conoce la URL de Cloud Run, hacer un primer deploy con
`QUEUE_DRIVER: inmemory`, obtener la URL con el comando de abajo, actualizar `IA_WORKER_URL` a
`<URL_DE_CLOUD_RUN>/v1/ia/procesar`, volver a poner `QUEUE_DRIVER: cloudtasks` y repetir el deploy:

```powershell
gcloud run services describe vetia-api --region us-central1 --project vethosia-production --format="value(status.url)"
```

Desplegar:

```powershell
gcloud run deploy $SERVICE `
  --image $IMAGE `
  --region $REGION `
  --project $PROJECT `
  --service-account $SA `
  --no-invoker-iam-check `
  --env-vars-file $ENV_FILE `
  --set-secrets "ANTHROPIC_API_KEY=ANTHROPIC_API_KEY:latest,OPENAI_API_KEY=OPENAI_API_KEY:latest,GEMINI_API_KEY=GEMINI_API_KEY:latest,IA_WORKER_SECRET=IA_WORKER_SECRET:latest,INVITE_SECRET=INVITE_SECRET:latest"
```

Notas:

- `--no-invoker-iam-check` deja Cloud Run invocable por HTTP; la seguridad de negocio la hace
  Firebase Bearer token en la API.
- Si la organizacion no permite `--no-invoker-iam-check`, usar la politica publica que apruebe el
  proyecto, por ejemplo `roles/run.invoker` para `allUsers`, y dejarlo documentado en el registro
  del release.
- En produccion no setear `FIRESTORE_EMULATOR_HOST`, `FIREBASE_AUTH_EMULATOR_HOST` ni
  `STORAGE_EMULATOR_HOST`.
- `CORS_ORIGIN` debe incluir el dominio real del frontend. Para dominio custom, agregar
  `https://vethosia.com` y `https://www.vethosia.com`.
- Si se habilita email real, montar tambien `SENDGRID_API_KEY` o `EMAIL_PASS`.

### 9.3 Health check

```powershell
Invoke-WebRequest "https://vetia-api-cwepwj6irq-uc.a.run.app/v1/health" -UseBasicParsing
```

Respuesta esperada: HTTP 200 con `status: ok`.

Smoke desde el script del repo:

```powershell
cd api
$env:SMOKE_BASE_URL="https://vetia-api-cwepwj6irq-uc.a.run.app"
npm run smoke
```

## 10. Desplegar frontend a Firebase Hosting

### 10.1 Preparar variables publicas de Firebase

Obtener config publica de la Web App:

```powershell
firebase apps:sdkconfig WEB 1:306398232425:web:3d5edaa1dda496e4f2c7f8 --project vethosia-production
```

Crear `frontend/.env.production.local` o exportar variables solo en la terminal del build. No
commitear ese archivo.

Valores productivos esperados:

```env
VITE_FIREBASE_API_KEY=<apiKey publica de Firebase Web App>
VITE_FIREBASE_AUTH_DOMAIN=vethosia-production.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=vethosia-production
VITE_FIREBASE_STORAGE_BUCKET=vethosia-production.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=306398232425
VITE_FIREBASE_APP_ID=1:306398232425:web:3d5edaa1dda496e4f2c7f8
VITE_FIREBASE_MEASUREMENT_ID=G-620ZZP7F69

VITE_USE_FIREBASE_EMULATORS=false
VITE_API_BASE_URL=https://vetia-api-cwepwj6irq-uc.a.run.app
VITE_USE_API_HC=true
VITE_USE_API_IA=true
VITE_USE_API_DOCS=true
VITE_USE_API_CRUD=true
VITE_EMAIL_REAL_ENABLED=false
VITE_WHATSAPP_COUNTRY_CODE=57
VETIA_BUILD_TARGET=live
```

`VITE_FIREBASE_API_KEY` es publica del cliente Firebase. No es una clave de IA ni una clave de
proveedor.

### 10.2 Build

```powershell
cd frontend
npm run build
```

El build ejecuta `frontend/scripts/verify-prod-build.mjs`. Debe terminar con:

```text
[verify-prod-build] OK (live) - Firebase project is vethosia-production.
```

Si falla por `missing required live API flag`, revisar que estas variables esten en `true`:

- `VITE_USE_API_HC`
- `VITE_USE_API_IA`
- `VITE_USE_API_DOCS`
- `VITE_USE_API_CRUD`

Si falla por URL inesperada, revisar que `VITE_API_BASE_URL` sea exactamente:

```text
https://vetia-api-cwepwj6irq-uc.a.run.app
```

### 10.3 Deploy Hosting

Desde la raiz o desde `frontend/`:

```powershell
firebase deploy --only hosting --project vethosia-production
```

Verificar que el `index.html` publicado apunta a los assets nuevos:

```powershell
$html = (Invoke-WebRequest -Uri https://vethosia-production.web.app/index.html -UseBasicParsing).Content
$html | Select-String -Pattern 'index-[A-Za-z0-9_-]+\.css|index-[A-Za-z0-9_-]+\.js' -AllMatches | ForEach-Object { $_.Matches.Value }
```

## 11. Desplegar Functions legacy

Solo necesario si se siguen usando rutas legacy. Para el flujo actual con flags API en `true`, el
frontend productivo debe usar `/v1`.

```powershell
cd functions
npm ci
firebase deploy --only functions --project vethosia-production
```

Secrets de Functions legacy:

```powershell
firebase functions:secrets:set EMAIL_PASS --project vethosia-production
firebase functions:secrets:set SENDGRID_API_KEY --project vethosia-production
```

## 12. Smoke post-deploy obligatorio

### 12.1 API publica

```powershell
Invoke-WebRequest "https://vetia-api-cwepwj6irq-uc.a.run.app/v1/health" -UseBasicParsing
```

Esperado: 200.

### 12.2 Frontend publico

```powershell
Invoke-WebRequest "https://vethosia-production.web.app" -UseBasicParsing
```

Esperado: 200 y HTML con asset JS/CSS.

### 12.3 Login y RBAC

Entrar con cuentas de smoke y validar:

| Rol | Debe ver |
|---|---|
| Veterinario | Dashboard clinico, pacientes, consultas, agenda, vacunas, brigadas |
| Admin Veterinaria | Dashboard sede, veterinaria, pacientes de sede, consumo |
| Admin Entidad / Gerencia | Dashboard entidad, sedes, brigadas, consumo maestro |
| Superadmin | Dashboard plataforma, entidades, veterinarias, auditoria/configuracion |

Verificar en DevTools/Network:

- `GET /v1/me` devuelve 200.
- No hay llamadas a Firestore directo para CRUD clinico cuando `VITE_USE_API_CRUD=true`.
- No hay URL `localhost`, `127.0.0.1`, `fake-api-key`, `vetia-dd652` ni API antigua en los assets.

### 12.4 Flujos minimos

1. Login.
2. Abrir dashboard.
3. Abrir pacientes.
4. Abrir detalle de paciente.
5. Abrir una consulta aprobada.
6. Generar/descargar PDF.
7. Revisar que email demo no haga envio real si `VITE_EMAIL_REAL_ENABLED=false`.
8. Abrir metricas/consumo por rol administrativo.

### 12.5 Smoke por API con token

Para endpoints protegidos se necesita un Firebase ID token del usuario. No commitear ni pegar tokens
en chats. Con token temporal:

```powershell
$TOKEN="<firebase_id_token>"
$headers=@{ Authorization="Bearer $TOKEN" }
Invoke-WebRequest "https://vetia-api-cwepwj6irq-uc.a.run.app/v1/me" -Headers $headers -UseBasicParsing
Invoke-WebRequest "https://vetia-api-cwepwj6irq-uc.a.run.app/v1/pacientes" -Headers $headers -UseBasicParsing
Invoke-WebRequest "https://vetia-api-cwepwj6irq-uc.a.run.app/v1/metricas" -Headers $headers -UseBasicParsing
```

## 13. Rollback

### 13.1 Rollback de Hosting

Opcion grafica:

1. Firebase Console.
2. Hosting.
3. Releases.
4. Seleccionar release anterior.
5. Roll back.

Opcion CLI si se tiene otro canal/version:

```powershell
firebase hosting:clone SOURCE_SITE_ID:SOURCE_CHANNEL_ID TARGET_SITE_ID:live --project vethosia-production
```

Para el site default, normalmente el rollback mas claro es desde consola.

### 13.2 Rollback de Cloud Run

Listar revisiones:

```powershell
gcloud run revisions list --service vetia-api --region us-central1 --project vethosia-production
```

Enviar 100% del trafico a una revision anterior:

```powershell
gcloud run services update-traffic vetia-api --region us-central1 --project vethosia-production --to-revisions <REVISION_ANTERIOR>=100
```

Verificar:

```powershell
gcloud run services describe vetia-api --region us-central1 --project vethosia-production --format="value(status.traffic)"
Invoke-WebRequest "https://vetia-api-cwepwj6irq-uc.a.run.app/v1/health" -UseBasicParsing
```

### 13.3 Rollback de reglas/indices

Reglas e indices vuelven por Git:

```powershell
git checkout <commit_anterior> -- firestore.rules firestore.indexes.json storage.rules
firebase deploy --only firestore:rules,firestore:indexes,storage --project vethosia-production
```

No usar `git reset --hard` si hay cambios locales no respaldados.

## 14. Checklist de entrega a otra persona

Entregar:

- URL del repo.
- Rama o commit exacto.
- Este documento: `docs/GUIA_DESPLIEGUE_PRODUCCION.md`.
- Project ID GCP/Firebase.
- Region.
- Lista de secrets requeridos, sin valores.
- Quien administra los valores de secrets.
- Cuentas de smoke y rol de cada una.
- Dominio final esperado.
- URL actual de API y Hosting.
- Revision Cloud Run actual.
- Ultimo commit desplegado.
- Comandos de smoke que pasaron.

No entregar:

- `.env.local`
- `.env.production.local`
- Tokens Firebase ID.
- Access tokens de `gcloud`.
- Valores de Secret Manager.
- Archivos de service account en JSON si no son estrictamente necesarios.

## 15. Registro recomendado por cada despliegue

Crear un archivo en `docs/releases/` con:

```md
# Release <fecha> <titulo>

- Commit:
- Rama:
- Fecha/hora:
- Responsable:
- API image:
- Cloud Run revision nueva:
- Cloud Run revision rollback:
- Hosting URL:
- Firebase project:
- Tests ejecutados:
- Smoke ejecutado:
- Riesgos residuales:
- Rollback:
```

## 16. Errores comunes

### La app devuelve al login despues de iniciar sesion

Revisar:

- `VITE_USE_API_CRUD=true` en build productivo.
- `VITE_API_BASE_URL` apunta a Cloud Run correcto.
- `GET /v1/me` responde 200.
- El usuario tiene claims/membership V2 valido.
- No se desplego un bundle viejo con fallback Firestore legacy.

### El login muestra configuracion local pendiente

Faltan variables Firebase `VITE_FIREBASE_*` en el build. Reconstruir Hosting con config publica real
de Firebase Web App.

### API no arranca en Cloud Run

Ver logs:

```powershell
gcloud logging read 'resource.type="cloud_run_revision" AND resource.labels.service_name="vetia-api"' --limit 50 --project vethosia-production
```

Errores tipicos:

- Falta `INVITE_SECRET` o es corto.
- Falta `IA_WORKER_SECRET`.
- `STT_PROVIDER=openai` sin `OPENAI_API_KEY`.
- `LLM_PROVIDER=anthropic` sin `ANTHROPIC_API_KEY`.
- `QUEUE_DRIVER=cloudtasks` sin `IA_WORKER_URL`.

### CORS

Si el frontend carga pero las llamadas `/v1` fallan por CORS:

- Confirmar `CORS_ORIGIN`.
- Incluir Hosting default y dominios custom.
- Redesplegar Cloud Run.

Ejemplo:

```powershell
CORS_ORIGIN=https://vethosia-production.web.app,https://vethosia-production.firebaseapp.com,https://vethosia.com,https://www.vethosia.com
```

### PDF no descarga

Revisar:

- La consulta esta aprobada.
- `VITE_USE_API_DOCS=true`.
- La API puede firmar URLs de Storage.
- Service account tiene permiso `roles/iam.serviceAccountTokenCreator` sobre si misma.
- Storage bucket correcto.

### Cloud Tasks no procesa IA

Revisar:

- Queue `vetia-ia` existe y esta `RUNNING`.
- `QUEUE_DRIVER=cloudtasks`.
- `IA_WORKER_URL` apunta a `/v1/ia/procesar`.
- `IA_WORKER_SECRET` esta montado.
- Logs de Cloud Run muestran requests al worker.

### Build frontend falla por URL bloqueada

El verificador rechaza:

- `localhost`
- `127.0.0.1`
- `fake-api-key`
- proyecto viejo `vetia-dd652`
- API vieja `vetia-api-306398232425.us-central1.run.app`
- `https://api.vethosia.com` hasta que se permita explicitamente en el verificador

Corregir variables y reconstruir.

## 17. Secuencia rapida para el proyecto actual

Esta es la secuencia compacta para `vethosia-production` cuando ya existen infra y secrets.

```powershell
# 1. Validar repo
git status --short
cd api ; npm ci ; npm run typecheck ; npm run lint ; npm run build ; npm run test:unit
cd ..\frontend ; npm ci ; npm run lint ; npm run typecheck ; npm run test:run
cd ..

# 2. API
$SHA = git rev-parse --short HEAD
$IMAGE = "us-central1-docker.pkg.dev/vethosia-production/vethosia-api/vetia-api:$SHA"
gcloud builds submit api --tag $IMAGE --project vethosia-production
gcloud run deploy vetia-api --image $IMAGE --region us-central1 --project vethosia-production

# 3. Reglas si cambiaron
firebase deploy --only firestore:rules,firestore:indexes,storage --project vethosia-production

# 4. Frontend
cd frontend
# setear VITE_* productivas o usar .env.production.local local no commiteado
npm run build
cd ..
firebase deploy --only hosting --project vethosia-production

# 5. Smoke
Invoke-WebRequest "https://vetia-api-cwepwj6irq-uc.a.run.app/v1/health" -UseBasicParsing
Invoke-WebRequest "https://vethosia-production.web.app" -UseBasicParsing
```

Importante: el paso rapido de API con `gcloud run deploy ... --image` no cambia env vars/secrets si
ya estan configurados en el servicio. Para un primer despliegue o cambios de env, usar el comando
completo de la seccion 9.2.
