# Role command centers visual harness evidence

Fecha: 2026-06-21
Rama: `design/role-command-centers-visual-harness-vethos-20260621`
Base: `design/role-command-centers-cleanup-vethos-20260621`

## Resumen

Se creo un harness visual local/test-only para renderizar los cuatro command centers por rol con fixtures sinteticos, sin login real, sin `/v1/me`, sin Firebase/Auth real, sin emuladores obligatorios, sin rutas productivas y sin datos reales.

El harness renderiza los componentes reales de command center mediante un entry HTML bajo `frontend/e2e/` y una config Vite dedicada que aplica aliases test-only a Auth, API client, Firebase y data legacy.

## Commits locales

- `9219bb6` `docs(design): plan role command centers visual harness`
- `e3b4943` `test(visual): add synthetic role command center fixtures`
- `086a2b6` `test(visual): add local role command center harness`
- `c027f67` `test(visual): capture role command center screenshots`
- `22b9ab8` `test(visual): keep harness lint-compatible`

## Archivos tocados

- `docs/design/ROLE_COMMAND_CENTERS_VISUAL_HARNESS_PLAN.md`
- `docs/design/ROLE_COMMAND_CENTERS_VISUAL_HARNESS_EVIDENCE.md`
- `docs/design/screenshots/role-command-centers/*.png`
- `frontend/e2e/role-command-centers.visual.spec.ts`
- `frontend/e2e/visual-harness.html`
- `frontend/e2e/visual-harness/main.tsx`
- `frontend/e2e/visual-harness/fixtures.ts`
- `frontend/e2e/visual-harness/mocks/api-client.ts`
- `frontend/e2e/visual-harness/mocks/auth-hooks.tsx`
- `frontend/e2e/visual-harness/mocks/consultas-data.ts`
- `frontend/e2e/visual-harness/mocks/firebase-storage.ts`
- `frontend/e2e/visual-harness/mocks/firebase.ts`
- `frontend/e2e/visual-harness/mocks/pacientes-api.ts`
- `frontend/playwright.role-command-centers.config.ts`
- `frontend/vite.visual-harness.config.ts`

No se tocaron `docs/GUIA_DESPLIEGUE_PRODUCCION.md`, `.codex/`, `verify-prod-build.mjs`, `guard-commercial-client-boundaries.mjs`, API, guards, RBAC, clinical flows, HC, SOAP, PDF, auditoria ni jobs.

## Como correr el harness

Desde la raiz del repo:

```powershell
cd frontend
npm exec -- playwright test --config=playwright.role-command-centers.config.ts
```

URLs locales servidas por Vite durante el test:

- `/e2e/visual-harness.html?role=veterinario`
- `/e2e/visual-harness.html?role=admin_veterinaria`
- `/e2e/visual-harness.html?role=admin_entidad`
- `/e2e/visual-harness.html?role=superadmin`

## Cobertura visual

Roles cubiertos:

- `veterinario`
- `admin_veterinaria`
- `admin_entidad`
- `superadmin`

Viewports cubiertos:

- `375x900` mobile
- `768x960` tablet
- `1440x1000` desktop

Validaciones Playwright por rol y viewport:

- El harness visible existe con `data-testid="role-command-center-visual-harness"`.
- El `data-role` coincide con el rol solicitado.
- Existe heading/identificador del rol.
- Existe la region de indicadores principales.
- Existe al menos una superficie visual principal (`.premium-card` o `.metric-tile`).
- No hay overflow horizontal accidental.
- No hay errores criticos de consola ni `pageerror`.

Resultado final:

```text
12 passed (12.4s)
```

## Screenshots versionados

Los 12 PNG se versionaron porque el tamano total es razonable: `5,938,670` bytes.

| Rol | Mobile 375 | Tablet 768 | Desktop 1440 |
| --- | --- | --- | --- |
| Veterinario | `docs/design/screenshots/role-command-centers/veterinario-mobile-375.png` | `docs/design/screenshots/role-command-centers/veterinario-tablet-768.png` | `docs/design/screenshots/role-command-centers/veterinario-desktop-1440.png` |
| Admin Veterinaria | `docs/design/screenshots/role-command-centers/admin_veterinaria-mobile-375.png` | `docs/design/screenshots/role-command-centers/admin_veterinaria-tablet-768.png` | `docs/design/screenshots/role-command-centers/admin_veterinaria-desktop-1440.png` |
| Admin Entidad | `docs/design/screenshots/role-command-centers/admin_entidad-mobile-375.png` | `docs/design/screenshots/role-command-centers/admin_entidad-tablet-768.png` | `docs/design/screenshots/role-command-centers/admin_entidad-desktop-1440.png` |
| Superadmin | `docs/design/screenshots/role-command-centers/superadmin-mobile-375.png` | `docs/design/screenshots/role-command-centers/superadmin-tablet-768.png` | `docs/design/screenshots/role-command-centers/superadmin-desktop-1440.png` |

## Deuda tokenizada repetida

Paso 5 no se ejecuto. Motivo: no habia una extraccion CSS suficientemente pequena y segura que no cambiara superficies compartidas mas alla del harness. Se priorizo cerrar el objetivo principal: reproducibilidad visual local por rol con fixtures sinteticos y screenshots.

Conteos antes/despues: no aplica, porque no se hizo refactor CSS tokenizado en esta fase.

## Comandos ejecutados y resultado

Preparacion:

```text
git status --short
git branch --show-current
git log --oneline -10
git checkout -b design/role-command-centers-visual-harness-vethos-20260621
```

Resultado: rama creada desde `design/role-command-centers-cleanup-vethos-20260621`. `docs/GUIA_DESPLIEGUE_PRODUCCION.md` permanecio como cambio local preexistente y `.codex/` permanecio untracked.

Harness visual:

```text
npm exec --prefix frontend playwright test --config=playwright.role-command-centers.config.ts
```

Resultado: fallo de invocacion. `npm` interpreto `--config` como opcion propia y no cargo la config dedicada.

```text
npm exec --prefix frontend -- playwright test --config=playwright.role-command-centers.config.ts
```

Resultado: fallo de cwd. Playwright busco `playwright.role-command-centers.config.ts` en la raiz.

```text
cd frontend
npm exec -- playwright test --config=playwright.role-command-centers.config.ts
```

Resultado: OK, `12 passed`.

Frontend:

```text
npm run guard:commercial-client-boundaries --prefix frontend
```

Resultado: OK, `24 documented Firebase boundary imports match the legacy allowlist`.

```text
npm run lint --prefix frontend
```

Resultado final: OK con 0 errores y 3 warnings preexistentes en `frontend/src/pages/SuperAdmin.tsx`.

```text
npm run typecheck --prefix frontend
```

Resultado: OK.

```text
npm run test:run --prefix frontend
```

Resultado: OK, `82 passed`, `361 passed`.

```text
npm run build --prefix frontend
```

Resultado inicial: fallo esperado con placeholders incompletos; `verify-prod-build.mjs` rechazo bundle por Firebase web API key y appId faltantes.

Resultado final: OK con perfil live controlado en variables de proceso. Se uso `VITE_API_BASE_URL=https://vetia-api-cwepwj6irq-uc.a.run.app`, flags API en `true`, appId publico esperado por el verificador y una API key dummy no secreta con forma valida para satisfacer el regex local. No se escribio `.env` ni se versionaron secretos.

API:

```text
npm run typecheck --prefix api
```

Resultado: OK.

```text
npm run lint --prefix api
```

Resultado: OK con 0 errores y 4 warnings preexistentes.

```text
npm run build --prefix api
```

Resultado: OK.

```text
npm run test:unit --prefix api
```

Resultado: OK, `44 passed`, `473 passed`.

## Riesgos residuales

- El harness no valida Auth/RBAC real, `/v1/me`, datos live ni permisos productivos; valida composicion visual local con fixtures sinteticos.
- Los aliases del harness dependen de rutas internas actuales. Si cambian imports de Auth/API/Firebase/data, el harness puede requerir ajuste.
- Los screenshots no son comparacion visual por snapshot; hoy son evidencia versionada y aserciones basicas. La siguiente fase puede convertir esto en regresion visual con umbrales.
- Build frontend paso con API key dummy no secreta de forma valida para el verificador; no es un artefacto apto para deploy.
- Persisten warnings preexistentes en `SuperAdmin.tsx` y API lint; no se tocaron por restriccion de alcance.

## Proximo objetivo recomendado

Agregar una fase de regresion visual controlada:

- Definir politica de actualizacion de screenshots.
- Agregar diff visual con umbrales conservadores.
- Separar baseline de evidencia manual.
- Evaluar una extraccion CSS tokenizada pequena solo si reduce repeticion sin tocar comportamiento ni rutas.

## Git status al cierre de validacion

```text
 M docs/GUIA_DESPLIEGUE_PRODUCCION.md
?? .codex/
```
