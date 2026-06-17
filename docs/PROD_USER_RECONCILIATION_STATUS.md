# Estado de reconciliación parcial de usuarios (producción)

Documento de registro operativo. No sustituye backups locales en `tmp/` ni el plan de migración V2.

## 1. Estado de la reconciliación parcial

Se ejecutó una **desactivación parcial segura** en Firebase Auth de producción. No es reconciliación completa hacia dominio `@vethosia.com`.

| Aspecto | Resultado |
|---------|-----------|
| Alcance | Solo 3 usuarios legacy/redundantes |
| Acción aplicada | `disabled=true` en Auth |
| Claims | Sin modificar |
| Colección `miembros` | Sin modificar |
| Data clínica | Sin modificar |
| Confirmación humana | `CONFIRMO_DESACTIVAR_SOLO_USUARIOS_LEGACY_REDUNDANTES` |

## 2. Fecha del cambio

**2026-06-17** (UTC: `2026-06-17T21:44:20Z` aprox.)

## 3. HEAD del repositorio al documentar

`24bd6d0` — `docs: add RBAC V2 claims migration plan`

## 4. Proyecto

`vethosia-production`

---

## 5. Usuarios desactivados

| Email | UID (abrev.) | Acción | Motivo |
|-------|--------------|--------|--------|
| `gerencia+asistente@nextvoiceia.com` | `vNFbSA8D…` | `disabled=true` | Legacy `asistente` deprecated |
| `gerencia+superadmin@nextvoiceia.com` | `i415ol61…` | `disabled=true` | Redundante; existe `superadmin@vethosia.com` |
| `asistente@vethosia.com` | `Fr2KQe6A…` | `disabled=true` | Legacy `asistente` deprecated |

Los usuarios **no fueron borrados**; pueden reactivarse si negocio lo requiere (artefactos de backup en `tmp/`, no versionados).

---

## 6. Usuarios protegidos que siguen activos

| Email | Rol legacy | orgId |
|-------|------------|-------|
| `gerencia@nextvoiceia.com` | `admin` | `GT1BZbIdWWS7fANv3EUW` |
| `gerencia+admin@nextvoiceia.com` | `admin` | `GT1BZbIdWWS7fANv3EUW` |
| `gerencia+entidad@nextvoiceia.com` | `admin` | `GT1BZbIdWWS7fANv3EUW` |
| `gerencia+veterinario@nextvoiceia.com` | `vet` | `GT1BZbIdWWS7fANv3EUW` |
| `gerencia@vethosia.com` | `admin` | `iVQURlMlESO5af6hbQ8I` |
| `superadmin@vethosia.com` | `superadmin` | — |
| `veterinario@vethosia.com` | `vet` | `iVQURlMlESO5af6hbQ8I` |

---

## 7. Org `GT1BZbIdWWS7fANv3EUW` (Vethosia)

**Conserva admins activos** tras la desactivación parcial.

| Admin activo | Rol |
|--------------|-----|
| `gerencia@nextvoiceia.com` | `admin` |
| `gerencia+admin@nextvoiceia.com` | `admin` |
| `gerencia+entidad@nextvoiceia.com` | `admin` |

Esta org concentra **data clínica real** (pacientes, consultas, citas, vacunas, brigadas, auditoría). Por eso **no** se desactivaron los admins `@nextvoiceia.com` en este run.

## 8. Org `iVQURlMlESO5af6hbQ8I` (Vethosia Operaciones)

**Conserva admin activo:** `gerencia@vethosia.com` (`admin`).

Candidata a org principal futura para usuarios `@vethosia.com`.

---

## 9. Smoke API post-cambio

Usuario de prueba: `gerencia@vethosia.com` (sin registrar tokens en este documento).

| Endpoint | HTTP |
|----------|-----:|
| `/v1/me` | 200 |
| `/v1/pacientes` | 200 |
| `/v1/consultas` | 200 |
| `/v1/suscripciones/me` | 200 |
| `/v1/pagos/me` | 200 |
| `/v1/pagos/config/me` | 200 |

API productiva: `https://vetia-api-cwepwj6irq-uc.a.run.app`

---

## 10. Riesgos restantes

| Riesgo | Estado |
|--------|--------|
| Reconciliación completa `@vethosia.com` | **Pendiente** |
| GT1BZb depende de admins `@nextvoiceia.com` | **Activo** — bloqueante para desactivar más cuentas |
| Migración/consolidación GT1BZb → iVQURlMl (o alternativa) | **Pendiente** |
| Usuarios desactivados no borrados | Cuentas Auth existen con `disabled=true` |
| Claims V2 | Sin migrar; ver `docs/RBAC_V2_CLAIMS_MIGRATION_PLAN.md` |

---

## 11. Decisión pendiente

Antes de reconciliación completa, definir el destino de **`GT1BZbIdWWS7fANv3EUW`**:

1. **Migrar** data y membresías a `iVQURlMlESO5af6hbQ8I`
2. **Mantener** como org histórica con admins `@nextvoiceia.com` temporalmente
3. **Convertir** en org principal real vinculando `gerencia@vethosia.com` como admin

Hasta esa decisión, no desactivar `gerencia@nextvoiceia.com` ni los demás admins/vets protegidos de GT1BZb.

---

## 12. Confirmación de límites respetados en el run

| Límite | Cumplido |
|--------|----------|
| Push | No |
| Deploy | No |
| Modificar usuarios fuera de los 3 listados | No |
| Cambiar custom claims | No |
| Escribir Firestore / data clínica | No |
| Tocar `.env` | No |
| Tocar `api/scripts/ops/` | No |
| Commitear `tmp/` | No |
| Imprimir tokens/contraseñas/datos clínicos en docs | No |
| Aplicar/borrar stash ops | No |

---

## Referencias relacionadas

- `docs/RBAC_V2_CLAIMS_MIGRATION_PLAN.md` — plan futuro de claims V2
- Artefactos locales (no versionados): `tmp/prod-partial-user-disable-report.md`, `tmp/prod-auth-users-before-partial-disable.json`
