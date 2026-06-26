# Controlled multirole smoke users

Fecha: 2026-06-21  
Ambiente: Firebase Auth/Firestore/Storage emulators.  
Restriccion: no usar contra produccion, no usar cuentas reales de clientes, no versionar secretos reales.

## Password local

Todos los usuarios del seed controlado usan el password local/emulador `VetIA-Smoke-Local-2026!`.

Este valor es no productivo, versionado solo para facilitar smoke local y no debe reutilizarse en cuentas reales, staging compartido ni produccion.

## Usuarios sembrados

| Rol smoke | Email local | UID | Claims V2 relevantes |
|---|---|---|---|
| Veterinario individual | `smoke.vet.individual@vetia.local` | `uid_smoke_vet_individual_20260621` | `role=veterinario`, `rol=vet`, `accountType=vet_individual`, `accountId=vet_uid_smoke_vet_individual_20260621`, `planOwnerType=vet`, `planOwnerId=vet_uid_smoke_vet_individual_20260621` |
| Veterinario | `smoke.veterinario@vetia.local` | `uid_smoke_veterinario_20260621` | `role=veterinario`, `rol=vet`, `accountId=vetclin_smoke_vethos_20260621`, `entidadId=ent_smoke_vethos_20260621`, `veterinariaId=vetclin_smoke_vethos_20260621`, `planOwnerId=ent_smoke_vethos_20260621` |
| Admin Veterinaria independiente | `smoke.admin.vet.ind@vetia.local` | `uid_smoke_admin_vet_ind_20260621` | `role=admin_veterinaria`, `rol=admin`, `accountId=vetclin_ind_smoke_vethos_20260621`, `veterinariaId=vetclin_ind_smoke_vethos_20260621`, `planOwnerType=veterinaria`, `planOwnerId=vetclin_ind_smoke_vethos_20260621` |
| Admin Veterinaria | `smoke.admin.veterinaria@vetia.local` | `uid_smoke_admin_veterinaria_20260621` | `role=admin_veterinaria`, `rol=admin`, `accountId=vetclin_smoke_vethos_20260621`, `entidadId=ent_smoke_vethos_20260621`, `veterinariaId=vetclin_smoke_vethos_20260621`, `planOwnerId=ent_smoke_vethos_20260621` |
| Admin Entidad | `smoke.admin.entidad@vetia.local` | `uid_smoke_admin_entidad_20260621` | `role=admin_entidad`, `rol=admin`, `accountId=ent_smoke_vethos_20260621`, `entidadId=ent_smoke_vethos_20260621`, `planOwnerId=ent_smoke_vethos_20260621` |
| Superadmin | `smoke.superadmin@vetia.local` | `uid_smoke_superadmin_20260621` | `role=superadmin`, `v=2`; no depende de `rol` legacy |

## Dataset sembrado

| Recurso | ID |
|---|---|
| Organizacion legacy/local | `org_smoke_vethos_20260621` |
| Entidad | `ent_smoke_vethos_20260621` |
| Veterinaria | `vetclin_smoke_vethos_20260621` |
| Veterinaria independiente | `vetclin_ind_smoke_vethos_20260621` |
| Plan owner vet individual | `vet_uid_smoke_vet_individual_20260621` |
| Paciente | `pac_smoke_vethos_20260621` |
| Consulta borrador | `cons_smoke_vethos_20260621` |
| Suscripcion | `sub_smoke_vethos_20260621` |
| Suscripcion vet individual | `sub_smoke_vet_individual_20260621` |
| Suscripcion veterinaria independiente | `sub_smoke_vetclin_ind_20260621` |
| Vacuna controlada | `vac_smoke_vethos_20260621` |
| Invitacion expirada | `inv_smoke_vethos_20260621` |

## Contrato clinico incluido

- Veterinario con `matriculaProfesional=TP-SMOKE-2026`.
- Firma textual/profesional: `Dra. Valeria Smoke - TP-SMOKE-2026`.
- Consulta en `borrador` con SOAP, signos vitales, diagnostico estructurado y medicamento sugerido.
- Cupo de consumo disponible para que `/v1/consultas/:id/aprobar` asigne HC y descuente uso.
- Logo institucional no se siembra como binario; el PDF debe usar fallback controlado `Vethos AI`, cubierto por contrato P0 clinico/legal.

## Comando

```powershell
npm run seed:smoke-multirole --prefix api
```

El seed falla cerrado si faltan `FIRESTORE_EMULATOR_HOST` o `FIREBASE_AUTH_EMULATOR_HOST`.
