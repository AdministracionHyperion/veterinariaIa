# Role command centers visual harness plan

Fecha: 2026-06-21
Rama: `design/role-command-centers-visual-harness-vethos-20260621`
Base: `design/role-command-centers-cleanup-vethos-20260621`

## Objetivo

Crear un harness visual local/test-only para renderizar los cuatro command centers por rol con fixtures sinteticos y capturar screenshots en 375, 768 y 1440 px sin login real, emuladores, Firebase/Auth, `/v1/me`, produccion ni cambios de rutas reales.

## Analisis de componentes

- `Dashboard.tsx` elige command center segun `useAuth`, `useMe`, `normalizarRol` y RBAC real. No es apto para el harness porque requiere sesion y `/v1/me`.
- `VeterinarioCommandCenter.tsx` necesita `me`, `user`, `usePacientes`, `useConsultas`, `listarCitas`, `listarCitasProximas2h`, `resumenVacunasPendientes` y `obtenerMetricas`.
- `AdminVeterinariaCommandCenter.tsx` necesita `me`, `usePacientes`, `obtenerMetricas`, `listarCitasProximas2h` y `BusinessOverview`.
- `AdminEntidadCommandCenter.tsx` necesita `me`, `obtenerMetricas` y `BusinessOverview`.
- `SuperAdminCommandCenter.tsx` necesita `me` y `obtenerMetricas`.
- `BusinessOverview` usa `miSuscripcion` y `obtenerConsumo`.

## Decision

Usar la opcion preferida con una pagina HTML test-only:

- `frontend/e2e/visual-harness.html`
- `frontend/e2e/visual-harness/main.tsx`
- `frontend/e2e/visual-harness/fixtures.ts`
- `frontend/vite.visual-harness.config.ts`
- `frontend/playwright.visual.config.ts`
- `frontend/e2e/role-command-centers.visual.spec.ts`

La config visual de Vite usara un plugin de alias solo para este harness. Los aliases reemplazan auth, API client, Firebase y data legacy por mocks/fixtures locales. Asi se renderizan los command centers reales, pero sin tocar backend, emuladores, Firebase ni Auth.

## Por que no toca auth/RBAC real

- No se importa `Dashboard.tsx`.
- No se llama `useMe`.
- No se llama `/v1/me`.
- Los `me` de cada rol se pasan como props sinteticas al command center correspondiente.
- `roleNavigation` se usa solo como logica de lectura para modulos visibles del perfil sintetico; no se cambian roles ni permisos productivos.

## Por que no entra al bundle productivo normal

- El HTML vive bajo `frontend/e2e/`.
- No hay link desde `App.tsx`, rutas reales ni navbar.
- La app normal usa `vite.config.ts`; el harness usa `vite.visual-harness.config.ts`.
- `npm run build --prefix frontend` no usa la config visual.
- Playwright visual usa `playwright.visual.config.ts`, sin `globalSetup` de e2e productivo.

## Como se ejecuta

Comando previsto:

```powershell
npm exec --prefix frontend playwright test --config=playwright.visual.config.ts e2e/role-command-centers.visual.spec.ts
```

URLs locales previstas:

- `/e2e/visual-harness.html?role=veterinario`
- `/e2e/visual-harness.html?role=admin_veterinaria`
- `/e2e/visual-harness.html?role=admin_entidad`
- `/e2e/visual-harness.html?role=superadmin`

## Screenshots

Salida prevista:

```text
docs/design/screenshots/role-command-centers/
```

Por cada rol:

- `375` mobile
- `768` tablet
- `1440` desktop

## Validaciones Playwright

- El role seleccionado renderiza sin pantalla de error.
- No hay errores criticos de consola.
- No hay scroll horizontal accidental.
- Existe el identificador/heading esperado por rol.
- Existen cards/KPIs principales.

## Riesgos residuales

- El harness no valida datos live ni auth real; valida composicion visual con fixtures.
- El mock por alias depende de imports actuales. Si cambian rutas internas de auth/API/data, el harness podria requerir ajuste.
- Los screenshots pueden ser pesados; si superan un tamano razonable se documentara y no se versionaran.
