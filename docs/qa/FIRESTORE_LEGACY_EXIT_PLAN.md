# Firestore Legacy Exit Plan

Fecha: 2026-06-21
Rama: `codex/p0-close-gates-vethos-20260621`

## Politica P0

El frontend comercial debe hablar con `/v1` para datos de negocio. Firebase Auth sigue siendo cliente, pero
Firestore, Storage y callable Cloud Functions quedan restringidos a una allowlist legacy documentada y bloqueada
por `npm run guard:commercial-client-boundaries --prefix frontend`.

El guard falla si aparece un import nuevo de:

- `firebase/firestore`
- `firebase/storage`
- `firebase/functions`
- `db` o `storage` desde `lib/firebase` / `services/firebase`

## Inventario allowlist

| Archivo | Frontera directa | Clasificacion | Estado comercial | Accion de salida |
|---|---|---|---|---|
| `frontend/src/lib/firebase.ts` | Firestore/Storage init | Infraestructura Firebase cliente | Permitido solo para Auth/emuladores y clientes legacy | Mantener sin CRUD; no agregar lecturas/escrituras aqui |
| `frontend/src/lib/mappers.ts` | `Timestamp` Firestore | Utilidad de compatibilidad | Permitido temporal | Reemplazar por serializacion API ISO/date cuando se retire Firestore cliente |
| `frontend/src/features/pacientes/api.ts` | Firestore + `db` | Legacy CRUD con `VITE_USE_API_CRUD=false` | No productivo comercial | Eliminar rama legacy cuando `/v1/pacientes` cubra smoke/demo completo |
| `frontend/src/features/consultas/data.ts` | Firestore + `db` | Legacy CRUD consultas con `VITE_USE_API_CRUD=false` | No productivo comercial | Eliminar rama legacy al cerrar HC/PDF/smoke por API |
| `frontend/src/features/brigadas/api.ts` | Firestore + `db` | Legacy CRUD brigadas con `VITE_USE_API_CRUD=false` | No productivo comercial | Migrar consultas faltantes a `/v1/brigadas` y retirar fallback |
| `frontend/src/features/consultas/api.ts` | Cloud Functions + Storage | Legacy HC/PDF/email/storage con flags docs/HC | No productivo comercial | Usar solo `/v1/consultas/:id/hc`, `/pdf`, `/email`; mover Storage server-side |
| `frontend/src/features/consultas/hooks.ts` | Storage | Legacy audio upload para IA | No productivo comercial | Enviar audio a `/v1/ia/transcribir` sin Storage cliente |
| `frontend/src/features/auth/hooks.tsx` | Firestore + `db` | Bootstrap/compatibilidad de perfil | Parcial legacy | Sustituir lecturas de `configuracion/acceso` y `veterinarios/{uid}` por `/v1/me`/tenant |
| `frontend/src/lib/orgContext.ts` | Firestore + `db` | Contexto org legacy | No autoridad comercial | Retirar y usar solo `/v1/me` como fuente de tenant |
| `frontend/src/pages/DetalleConsulta.tsx` | Firestore + `db` | Lookup de perfil veterinario | Parcial legacy | Obtener matricula/firma/logo desde API junto a consulta/PDF |
| `frontend/src/pages/Perfil.tsx` | Firestore + `db` | Perfil veterinario editable | Parcial legacy | Crear endpoints `/v1/me/profile` GET/PATCH con RBAC API |
| `frontend/src/pages/NuevosPaciente.tsx` | Storage + `storage` | Foto paciente directa a Storage | No productivo comercial | Crear endpoint/upload firmado server-side o adjuntos via API |
| `frontend/src/lib/logoStorage.ts` | Storage + `storage` | Logos entidad/veterinaria directos | No productivo comercial | Mover carga a `/v1/storage` o endpoint de configuracion con validacion tenant |

## Prioridades

- P0: impedir expansion de Firestore/Storage/Functions cliente mediante guard estatico.
- P1: cerrar rutas activas sin flag API: `Perfil`, `DetalleConsulta`, `NuevosPaciente`, `logoStorage`, `orgContext`.
- P1: retirar Cloud Functions cliente en `features/consultas/api.ts`.
- P2: borrar shim `services/firebase.ts` cuando no haya imports legacy.

## Evidencia requerida

Comandos minimos despues de tocar la allowlist:

```powershell
npm run guard:commercial-client-boundaries --prefix frontend
npm run lint --prefix frontend
npm run typecheck --prefix frontend
npm run test:run --prefix frontend
```

El build comercial (`npm run build --prefix frontend`) tambien ejecuta el guard antes de emitir el bundle.
