# PDF Scope Remediation - Fase 1 Frontend Solo /v1

Fecha: 2026-06-26.

Rama: `codex/pdf-scope-compliance-loop-20260626`.

## Resultado

Estado de fase: PASS funcional.

Objetivo cerrado: los flujos funcionales del frontend para pacientes, consultas, aprobacion, PDF/email/WhatsApp, brigadas, perfil y auth ya no usan Firestore writes ni Cloud Functions callable legacy en codigo productivo. Los caminos quedan obligados a `/v1`.

Nota de build: `npm run build` compilo TypeScript, paso `guard:commercial-client-boundaries` y genero el bundle Vite, pero fallo en `scripts/verify-prod-build.mjs` porque exige variables reales de produccion/Firebase. No se inyectaron secrets ni valores falsos. Para esta fase se considera no ejecutable seguro el cierre completo de production-bundle verification sin entorno autorizado.

## Cambios funcionales

| Area | Estado | Evidencia |
|---|---|---|
| Feature flags | CERRADO | `frontend/src/lib/featureFlags.ts` fuerza `/v1` por defecto y en produccion. El fallback solo puede apagarse fuera de produccion con `VITE_ALLOW_LEGACY_FIREBASE=true`. |
| Pacientes | CERRADO | `frontend/src/features/pacientes/api.ts` usa solo `GET/POST/PATCH/DELETE /v1/pacientes`. |
| Consultas CRUD | CERRADO | `frontend/src/features/consultas/data.ts` usa solo `/v1/consultas`; crear consulta no envia `numeroHC`; aprobar usa `POST /v1/consultas/:id/aprobar`. |
| HC legacy | CERRADO | `frontend/src/features/consultas/api.ts` ya no exporta `generarNumeroHC`; `frontend/src/features/consultas/hooks.ts` ya no pide HC desde el cliente al crear consulta. |
| PDF clinico | CERRADO | `frontend/src/features/consultas/api.ts` usa `POST /v1/consultas/:id/pdf`, `/whatsapp`, `/email`; `frontend/src/pages/DetalleConsulta.tsx` elimino jsPDF productivo y la subida `historiales/*.pdf` desde cliente. |
| Brigadas | CERRADO | `frontend/src/features/brigadas/api.ts` usa solo `/v1/brigadas` y subrutas. |
| Auth/perfil | CERRADO | `frontend/src/features/auth/hooks.tsx` usa Firebase Auth cliente permitido y `/v1/me` para perfil/acceso; `frontend/src/pages/Perfil.tsx` lee/actualiza por `/v1/me`. |
| Guard test | CERRADO | `frontend/src/test/noClientFunctionalFirestoreWrites.test.ts` falla si vuelve `firebase/functions`, `httpsCallable`, `generarNumeroHC` o writes Firestore cliente. |

## Tests actualizados/agregados

- `frontend/src/lib/featureFlags.test.ts`
- `frontend/src/features/pacientes/api.test.ts`
- `frontend/src/features/consultas/data.test.ts`
- `frontend/src/features/consultas/api.test.ts`
- `frontend/src/features/consultas/hooks.test.tsx`
- `frontend/src/features/brigadas/api.test.ts`
- `frontend/src/features/auth/hooks.test.tsx`
- `frontend/src/test/noClientFunctionalFirestoreWrites.test.ts`

## Barridos legacy

Comandos:

- `rg -n 'from [''\""]firebase/functions[''\""]|httpsCallable|\bgenerarNumeroHC\b|\b(addDoc|updateDoc|deleteDoc|setDoc)\b' frontend/src --glob '!**/*.test.*' --glob '!**/*.spec.*'`
- `rg -n 'renderHistoriaClinicaPDF\(|construirUrlWhatsApp\(|obtenerUrlPDF\([^\n]*=>' frontend/src --glob '!**/*.test.*' --glob '!**/*.spec.*'`
- `rg -n 'firebase/storage|uploadBytes|getDownloadURL' frontend/src --glob '!**/*.test.*' --glob '!**/*.spec.*'`

Resultados:

- Firestore writes productivos / Cloud Functions callable / `generarNumeroHC`: sin coincidencias.
- PDF cliente productivo desde `DetalleConsulta`: sin coincidencias.
- Storage directo restante:
  - `frontend/src/features/consultas/hooks.ts`: audio de consulta. Permitido temporalmente por Fase 1.
  - `frontend/src/lib/logoStorage.ts`: logo de cuenta. Permitido temporalmente por Fase 1.
  - `frontend/src/pages/NuevosPaciente.tsx`: foto de paciente. Riesgo pendiente porque no hay endpoint server-side equivalente todavia.

## Validaciones ejecutadas

| Comando | Resultado |
|---|---|
| `frontend: npm run typecheck` | PASS |
| `frontend: npm run lint` | PASS sin errores; 3 warnings preexistentes en `frontend/src/pages/SuperAdmin.tsx`. |
| `frontend: npm run test:run` | PASS, 83 archivos, 361 tests. |
| `frontend: npm run build` | PARCIAL: TypeScript PASS, guard PASS, Vite build PASS; `verify-prod-build` FAIL por ausencia de env real production/Firebase. No se inyectaron secrets ni valores falsos. |
| `api: npm run typecheck` | PASS |
| `api: npm run lint` | PASS sin errores; 4 warnings preexistentes en SaaS/Tenant. |
| `api: npm run test:unit` | PASS, 44 suites, 473 tests. |
| `api: npm run build` | PASS |
| `git diff --check` | PASS |

Rules/emuladores/E2E: no ejecutados en Fase 1; quedan para Fases 4 y 8 segun alcance del loop.

## Riesgos restantes

- `frontend/src/pages/NuevosPaciente.tsx` conserva subida directa de foto de paciente a Storage. Debe migrarse a endpoint server-side o quedar cubierta por reglas Storage estrictas en Fase 4/7.
- `frontend/src/features/consultas/pdf.ts` conserva renderer jsPDF solo para pruebas/unitarias; no queda invocado por el flujo productivo.
- El production-bundle verification requiere entorno real autorizado. No debe cerrarse con valores falsos.

## Confirmaciones

- Deploy ejecutado: NO.
- Push ejecutado: NO.
- Merge ejecutado: NO.
- Produccion tocada: NO.
- Secrets tocados: NO.
- `.env` tocado: NO.
- Cambios preexistentes `docs/GUIA_DESPLIEGUE_PRODUCCION.md` y `.codex/` incluidos en commit: NO.
