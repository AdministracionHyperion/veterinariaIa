# Role command centers visual regression evidence

Fecha: 2026-06-21
Rama: `design/role-command-centers-visual-regression-vethos-20260621`
Base: `design/role-command-centers-visual-harness-vethos-20260621`

## Resumen

Se convirtio el harness visual local/test-only de los command centers por rol en una regresion visual controlada con:

- Politica formal de actualizacion de screenshots.
- Modo `capture` para evidencia documental.
- Modo `check` para comparacion automatica con baseline Playwright.
- Modo `update` para actualizar baseline de regresion.
- Baseline versionado para 4 roles x 3 viewports.
- Contact sheet para revision humana de las 12 capturas.

No se tocaron rutas productivas, Auth/RBAC, `roleNavigation`, API, guards, clinical flows, HC, SOAP, PDF, auditoria ni jobs.

## Commits locales de esta fase

- `afd1fd1` `docs(design): define visual regression policy`
- `66119ce` `test(visual): add role command center regression checks`
- `eb1269b` `test(visual): stabilise role command center screenshots`
- `9e4657e` `docs(design): add role command center screenshot contact sheet`
- Este documento: `docs(design): record role command centers visual regression evidence`

## Archivos tocados

- `docs/design/VISUAL_REGRESSION_POLICY.md`
- `docs/design/ROLE_COMMAND_CENTERS_VISUAL_REGRESSION_EVIDENCE.md`
- `docs/design/screenshots/role-command-centers/CONTACT_SHEET.md`
- `frontend/e2e/role-command-centers.visual.spec.ts`
- `frontend/e2e/role-command-centers.visual.spec.ts-snapshots/*.png`
- `frontend/package.json`
- `frontend/playwright.role-command-centers.config.ts`
- `frontend/scripts/run-role-command-centers-visual.mjs`

Archivos explicitamente no tocados:

- `docs/GUIA_DESPLIEGUE_PRODUCCION.md`
- `.codex/`
- `frontend/scripts/verify-prod-build.mjs`
- `frontend/scripts/guard-commercial-client-boundaries.mjs`
- API, guards, RBAC, `roleNavigation`, HC, SOAP, PDF, auditoria y jobs.

## Comandos visuales

Ejecutar desde la raiz del repo:

```powershell
npm run visual:role-command-centers:capture --prefix frontend
npm run visual:role-command-centers --prefix frontend
npm run visual:role-command-centers:update --prefix frontend
```

Equivalentes desde `frontend/`:

```powershell
npm run visual:role-command-centers:capture
npm run visual:role-command-centers
npm run visual:role-command-centers:update
```

## Resultado Playwright

Capture final:

```text
npm run visual:role-command-centers:capture --prefix frontend
12 passed (12.6s)
```

Regression/check final:

```text
npm run visual:role-command-centers --prefix frontend
12 passed (14.7s)
```

Update baseline ejecutado durante la fase:

```text
npm run visual:role-command-centers:update --prefix frontend
12 passed
```

Validaciones por test:

- Harness visible con `data-testid="role-command-center-visual-harness"`.
- `data-role` coincide con el rol solicitado.
- Heading/identificador del rol visible.
- Region de indicadores principales visible.
- Superficie principal visible (`.premium-card` o `.metric-tile`).
- Sin overflow horizontal accidental.
- Sin errores criticos de consola ni `pageerror`.
- Snapshot full-page comparado contra baseline en modo `check`.

## Baseline y screenshots

Baseline automatizado de regresion:

```text
frontend/e2e/role-command-centers.visual.spec.ts-snapshots/
```

Archivos baseline:

- `veterinario-mobile-375.png`
- `veterinario-tablet-768.png`
- `veterinario-desktop-1440.png`
- `admin-veterinaria-mobile-375.png`
- `admin-veterinaria-tablet-768.png`
- `admin-veterinaria-desktop-1440.png`
- `admin-entidad-mobile-375.png`
- `admin-entidad-tablet-768.png`
- `admin-entidad-desktop-1440.png`
- `superadmin-mobile-375.png`
- `superadmin-tablet-768.png`
- `superadmin-desktop-1440.png`

Evidencia documental:

```text
docs/design/screenshots/role-command-centers/
```

Contact sheet:

```text
docs/design/screenshots/role-command-centers/CONTACT_SHEET.md
```

Roles cubiertos:

- `veterinario`
- `admin_veterinaria`
- `admin_entidad`
- `superadmin`

Viewports cubiertos:

- `375x900`
- `768x960`
- `1440x1000`

## Politica de actualizacion

Definida en:

```text
docs/design/VISUAL_REGRESSION_POLICY.md
```

Resumen operativo:

- `visual:role-command-centers` revisa regresion contra baseline.
- `visual:role-command-centers:update` actualiza baseline solo con cambio visual intencional y revision humana.
- `visual:role-command-centers:capture` actualiza evidencia documental, no la fuente automatica de verdad.
- Umbral automatizado: `maxDiffPixelRatio: 0.01`, `animations: "disabled"`, `caret: "hide"`.
- No se aceptan overflow horizontal, cards cortadas, perdida de heading/rol, texto ilegible, cambios grandes no documentados ni datos reales.

## Estabilidad agregada

- `prefers-reduced-motion` emulado con `reducedMotion: "reduce"`.
- Animaciones, transiciones y caret desactivados por CSS test-only antes de screenshot.
- Fecha del navegador fijada en `2026-06-21T14:30:00.000Z`.
- Espera de `document.fonts.ready` y dos frames de `requestAnimationFrame`.
- El test mantiene las validaciones semanticas y de layout; no se relajaron checks para hacer pasar snapshots.

## Validaciones frontend

```text
npm run guard:commercial-client-boundaries --prefix frontend
OK - 24 documented Firebase boundary imports match the legacy allowlist.
```

```text
npm run lint --prefix frontend
OK con 0 errores y 3 warnings preexistentes en frontend/src/pages/SuperAdmin.tsx.
```

```text
npm run typecheck --prefix frontend
OK.
```

```text
npm run test:run --prefix frontend
OK - 82 test files passed, 361 tests passed.
```

```text
npm run build --prefix frontend
OK - verify-prod-build OK (live).
```

Build frontend se ejecuto con variables de proceso efimeras: API live permitida, flags API en `true`, appId publico esperado por el verificador y API key dummy no secreta con forma valida para el regex local. No se escribio `.env` ni se versionaron secretos.

## Validaciones API

```text
npm run typecheck --prefix api
OK.
```

```text
npm run lint --prefix api
OK con 0 errores y 4 warnings preexistentes.
```

```text
npm run build --prefix api
OK.
```

```text
npm run test:unit --prefix api
OK - 44 suites passed, 473 tests passed.
```

## Que sigue sin validar

- Auth/RBAC real y `/v1/me`; el harness sigue siendo test-only con fixtures.
- Datos live, permisos productivos y navegacion real.
- Diferencias cross-browser; baseline actual usa proyecto `chromium`.
- Revision humana final de producto/diseno sobre el contact sheet.
- Regresion visual en CI; esta fase deja scripts y baseline local versionados.

## Riesgos residuales

- Los snapshots pueden variar entre sistemas si cambian fuentes, renderizado de Chromium o entorno de Playwright.
- Los aliases del harness dependen de imports internos actuales de Auth/API/Firebase/data.
- El umbral `0.01` tolera ruido pequeno, pero cambios estructurales aun requieren revision humana.
- Las warnings preexistentes de frontend/API lint no se corrigieron por alcance.

## Confirmaciones

- No deploy.
- No push.
- No Firebase Hosting.
- No cambios de trafico Cloud Run.
- No escritura en produccion.
- No secretos productivos.
- No datos reales de clientes en fixtures, screenshots ni snapshots.
- No cambios en clinica, HC, SOAP, PDF, auditoria, jobs, API, guards, RBAC ni `roleNavigation`.
- No se tocaron `verify-prod-build.mjs` ni `guard-commercial-client-boundaries.mjs`.
- `docs/GUIA_DESPLIEGUE_PRODUCCION.md` siguio como cambio local preexistente y no se stageo.
- `.codex/` siguio untracked y no se stageo.

## Git status al cierre

```text
 M docs/GUIA_DESPLIEGUE_PRODUCCION.md
?? .codex/
```
