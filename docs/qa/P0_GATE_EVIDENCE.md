# P0 Gate Evidence - Vethos AI / VetIA

Fecha: 2026-06-21
Rama: `codex/p0-close-gates-vethos-20260621`
Restricciones: sin deploy, sin push, sin secretos, sin escritura productiva, sin tocar `docs/GUIA_DESPLIEGUE_PRODUCCION.md`.

## Commits locales

| Commit | Mensaje | Alcance |
|---|---|---|
| `98f5e0d` | `docs(qa): add pdf-first radical audit` | Auditoria y matriz PDF-first inicial. |
| `af415a5` | `fix(p0): restore api and frontend validation gates` | Test vacunas inicial y correcciones lint frontend. |
| `cf2fd9f` | `fix(p0): enforce commercial build flags safely` | Perfil de entorno seguro para build comercial controlado. |
| `c534af4` | `fix(p0): block legacy firestore paths in commercial builds` | Guard estatico Firestore/Storage/Functions + plan de salida legacy. |
| `b82713d` | `fix(p0): keep vacunas reminder tests type-safe` | Reloj fijo en tests de vacunas sin cambiar firma productiva. |

## Evidencia por fase

| Fase | Comando | Resultado |
|---|---|---|
| Step 0 | `git status --short` | Detecto `docs/GUIA_DESPLIEGUE_PRODUCCION.md` modificado previamente y docs QA pendientes; la guia no se stageo. |
| Step 0 | `git diff -- docs/GUIA_DESPLIEGUE_PRODUCCION.md` | Diff no vacio preexistente; no se modifico ni commiteo. |
| Step 0 | `git commit -m "docs(qa): add pdf-first radical audit"` | Exit 0, commit `98f5e0d`. |
| Step 0 | `git switch -c codex/p0-close-gates-vethos-20260621` | Exit 0, rama creada. |
| P0-A | `npm run test:unit --prefix api` | Falla inicial por expectativa temporal de vacunas; luego exit 0, 43 suites/454 tests. |
| P0-A | `npm run lint --prefix frontend` | Exit 0; 3 warnings `react-hooks/exhaustive-deps` en `SuperAdmin.tsx`. |
| P0-A | `npm run typecheck --prefix frontend` | Exit 0. |
| P0-A | `npm run test:run --prefix frontend` | Exit 0, 81 archivos/350 tests. |
| P0-B | `npm run build --prefix frontend` | Falla esperada sin env: `verify-prod-build` rechaza flags live y Firebase web config faltantes. |
| P0-B | Build live con env sintetico en memoria | Exit 0; Vite build OK; `verify-prod-build` OK live. La API key Firebase usada fue sintetica/no real y no se escribio a disco. |
| P0-C | `npm run guard:commercial-client-boundaries --prefix frontend` | Exit 0; 24 imports de frontera Firebase documentados en allowlist legacy. |
| P0-C | `npm run build --prefix frontend` con env sintetico | Exit 0; ejecuta guard, Vite build y `verify-prod-build` OK live. |

## Validacion final

Estos comandos deben mantenerse verdes antes de cualquier smoke comercial:

| Comando | Resultado esperado en esta rama |
|---|---|
| `npm run typecheck --prefix api` | Exit 0. |
| `npm run lint --prefix api` | Exit 0; 4 warnings existentes. |
| `npm run build --prefix api` | Exit 0. |
| `npm run test:unit --prefix api` | Exit 0; 43 suites/454 tests. |
| `npm run lint --prefix frontend` | Exit 0; 3 warnings existentes en `SuperAdmin.tsx`. |
| `npm run typecheck --prefix frontend` | Exit 0. |
| `npm run test:run --prefix frontend` | Exit 0; 81 archivos/350 tests. |
| `npm run build --prefix frontend` | Exit 0 solo con perfil live/preview valido; sin env falla correctamente. |

## P0 cerrados o mitigados

| P0 | Estado | Nota |
|---|---|---|
| P0-01 validaciones locales | Cerrado localmente | Gates API/frontend pasan con perfil build controlado. |
| P0-02 frontend `/v1` only | Mitigado | Guard bloquea expansion de legacy; aun existen rutas legacy allowlist. |
| P0-05 vacunas/jobs | Parcial | Divergencia test/servicio cerrada; falta smoke de job semanal. |

## P0 abiertos

| P0 | Motivo |
|---|---|
| HC obligatorio al aprobar | `/aprobar` aun no garantiza numero HC atomico. |
| PDF clinico completo | Falta evidencia/implementacion de logo real, firma/matricula obligatoria, HC obligatorio y auditoria por canal. |
| Smoke multirol | No se ejecuto smoke con dataset controlado ni cuentas productivas. |

Conclusion: Fase 0 tecnica local queda cerrada/mitigada, pero VetIA no debe declararse listo para demo comercial hasta cerrar HC obligatorio, PDF clinico completo y smoke multirol controlado.
