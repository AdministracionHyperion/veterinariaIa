# Decision de scope para admin.veterinaria@vethosia.com

## Decision

No crear todavia el usuario `admin.veterinaria@vethosia.com`.

El usuario no debe existir en Auth ni recibir claims hasta que produccion tenga un `veterinariaId`
real y un scope V2 suficiente para representar correctamente a un `admin_veterinaria`.

## Motivo

El rol `admin_veterinaria` requiere un contexto de veterinaria/sede concreto. En el estado actual de
produccion no existe un `veterinariaId` confiable que permita separar esa vista de la vista de
entidad.

Crear el usuario antes de ese scope haria que el sistema tenga que inferir permisos desde datos
legacy incompletos. Esa inferencia es insegura para una entrega controlada.

## Estado actual de produccion

- `admin.veterinaria@vethosia.com` no existe en Firebase Auth.
- No hay documentos en `veterinarias/`.
- No hay documentos en `entidades/`.
- No hay miembros con `veterinariaId`.
- No hay data clinica con `veterinariaId`.
- La data clinica actual vive por `orgId` legacy.
- `/v1/me` hoy devuelve `rol` legacy y no hidrata correctamente `role=admin_veterinaria`.

## Riesgo de crearlo ahora

Si se crea `admin.veterinaria@vethosia.com` con `role=admin_veterinaria` y `rol=admin`, la UI y
algunos flujos legacy podrian interpretarlo como `admin_entidad`.

Ese resultado seria incorrecto porque:

- mostraria capacidades de entidad cuando el usuario deberia estar limitado a una veterinaria/sede;
- podria confundir la validacion funcional contra el PDF;
- dejaria una cuenta final con permisos ambiguos;
- haria mas dificil distinguir un error de claims de un error real de producto.

## Pre-requisitos antes de crear el usuario

1. Decidir cual es el `orgId` principal que se va a clasificar como entidad o veterinaria.
2. Crear o backfillear `veterinarias/{veterinariaId}` con mapping revisado.
3. Definir si la veterinaria hereda plan de entidad o es `planOwner` propio.
4. Alinear `/v1/me` para exponer el `role` V2 y los campos de scope necesarios:
   - `role=admin_veterinaria`
   - `accountId`
   - `accountType`
   - `veterinariaId`
   - `entidadId` si aplica
   - `membershipId`
   - `planOwnerType`
   - `planOwnerId`
   - `orgId` / `rol` legacy solo como compatibilidad
5. Validar frontend con fixture real de `admin_veterinaria`.
6. Validar API con tests/smoke de aislamiento por `veterinariaId`.
7. Crear el usuario y password solo despues de que los puntos anteriores esten verificados.

## Usuarios finales actuales

Los usuarios finales habilitados para la entrega controlada actual son:

- `superadmin@vethosia.com`
- `gerencia@vethosia.com`
- `veterinario@vethosia.com`

## Roles no habilitados como usuarios nuevos

- `asistente` no se debe reactivar. Queda solo como legacy/deprecated, sin permisos V2 nuevos.
- `sistema` no es usuario Auth. Solo puede usarse como actor interno de jobs, auditoria y procesos
  automaticos server-side.

## Criterio de salida

`admin.veterinaria@vethosia.com` podra crearse cuando exista evidencia de:

- `veterinariaId` real en produccion;
- membership V2 persistido con scope completo;
- `/v1/me` devolviendo el role/scope V2 correcto;
- UI mostrando solo modulos de veterinaria;
- API negando acceso cruzado fuera de esa veterinaria;
- pruebas o smokes verdes para el flujo `admin_veterinaria`.
