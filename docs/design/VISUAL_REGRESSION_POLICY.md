# Visual regression policy

Fecha: 2026-06-21
Alcance inicial: role command centers de VetIA.

## Objetivo

La regresion visual protege cambios accidentales en dashboards operativos por rol sin convertir el harness en una ruta productiva, sin depender de datos reales y sin reemplazar revision humana de producto.

## Tipos de imagen

| Tipo | Ruta | Proposito |
| --- | --- | --- |
| Baseline de regresion | `frontend/e2e/role-command-centers.visual.spec.ts-snapshots/` | Comparacion automatica de Playwright con `toHaveScreenshot`. |
| Evidencia visual manual | `docs/design/screenshots/role-command-centers/` | Capturas revisables por producto/diseno y documentacion de auditoria. |
| Documentacion | `docs/design/screenshots/role-command-centers/CONTACT_SHEET.md` | Indice humano de las 12 capturas y checklist de revision. |

## Que screenshots son baseline

Son baseline los PNG creados por Playwright dentro de:

```text
frontend/e2e/role-command-centers.visual.spec.ts-snapshots/
```

Cada baseline representa un rol y viewport:

- `veterinario`: `375x900`, `768x960`, `1440x1000`
- `admin_veterinaria`: `375x900`, `768x960`, `1440x1000`
- `admin_entidad`: `375x900`, `768x960`, `1440x1000`
- `superadmin`: `375x900`, `768x960`, `1440x1000`

Las capturas bajo `docs/design/screenshots/role-command-centers/` no son la fuente automatica de verdad; son evidencia manual versionada.

## Comandos

Ejecutar desde `frontend/`.

Revision de regresion:

```powershell
npm run visual:role-command-centers
```

Actualizar baseline automatica:

```powershell
npm run visual:role-command-centers:update
```

Actualizar evidencia documental:

```powershell
npm run visual:role-command-centers:capture
```

## Cuando se permite actualizar baseline

Actualizar baseline solo cuando se cumplan todas estas condiciones:

- El cambio visual es intencional y esta descrito en el PR o documento de evidencia.
- La revision humana confirma que las 12 capturas siguen siendo legibles, densas y operativas.
- No hay overflow horizontal, cards cortadas ni texto ilegible.
- El rol/heading esperado sigue visible.
- No se introducen datos reales, secretos, IDs productivos ni informacion de clientes.
- No se toca Auth, RBAC, rutas reales, API, clinical flows, HC, SOAP, PDF, jobs ni guards para hacer pasar el test.

## Umbrales permitidos

La comparacion automatica usa `toHaveScreenshot` con:

- `maxDiffPixelRatio: 0.01`
- `animations: "disabled"`
- `caret: "hide"`

El umbral tolera diferencias menores de renderizado local, pero no autoriza cambios estructurales. Si un cambio supera el umbral, debe tratarse como regresion hasta que se revise y documente.

## Cambios que requieren revision humana

- Reacomodo de columnas, cards, listas o metricas.
- Cambio de jerarquia visual, heading, CTA o etiquetas de estado.
- Variacion relevante de color, contraste, densidad, radios o sombras.
- Cambio responsive en mobile `375px` o tablet `768px`.
- Actualizacion de fixtures visuales.
- Cambio en aliases del harness o mocks de datos.

## Que no se debe aceptar

- Overflow horizontal.
- Cards cortadas o contenido que sale del contenedor.
- Texto ilegible, truncado sin intencion o solapado.
- Perdida de heading, rol o region de indicadores.
- Cambios visuales grandes no documentados.
- Screenshots con datos reales, emails reales, secretos o IDs productivos.
- Regresiones aprobadas para esconder fallos de UI.
- Cambios al producto real solo para satisfacer la comparacion visual.

## Responsabilidad

El check automatizado bloquea regresiones obvias. La aprobacion final de baseline requiere juicio humano de QA frontend, diseno y producto cuando el cambio afecte la percepcion comercial o clinica.
