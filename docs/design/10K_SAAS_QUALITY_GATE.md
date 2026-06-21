# 10K SaaS quality gate for VetIA

Fecha: 2026-06-21
Uso: gate obligatorio antes de cualquier fase visual comercial.

## Objetivo

Convertir la idea de "10K website" en una barra objetiva para VetIA: producto clinico premium, usable en demo comercial controlada, sin romper seguridad, RBAC ni fronteras cliente/API.

## Gate P0: bloqueo inmediato

Un cambio visual queda bloqueado si cumple cualquiera de estas condiciones:

| Area | Criterio P0 | Evidencia requerida |
| --- | --- | --- |
| Seguridad | Introduce Firestore directo nuevo o logica de tenant en frontend | `guard-commercial-client-boundaries` limpio |
| RBAC | Cambia rutas/roles/claims sin pruebas | Tests de rutas/RBAC y revision de diff |
| Clinico | Toca HC, SOAP, PDF, sharing, aprobacion o jobs sin plan P0 separado | Diff sin archivos clinicos sensibles |
| Secretos | Agrega `VITE_*` con secretos o muestra claves/proveedores | Revision de env y bundle |
| Produccion | Hace deploy, push o escritura prod | No permitido en esta fase |
| Build | Rompe lint/typecheck/test/build | Validaciones rojas |
| Accesibilidad basica | Quita labels/foco/teclado en flujo critico | Test o inspeccion manual |
| Responsive | Causa scroll horizontal o solapamiento en 375px | Screenshot o evidencia manual |

## Gate P1: requerido antes de demo comercial

| Area | Criterio | Umbral |
| --- | --- | --- |
| Tokens | Componentes nuevos usan tokens, no hex directos | 0 nuevos hex literals salvo logos externos |
| Contraste | Texto normal AA | 4.5:1 minimo |
| Foco | Todos los controles tienen `:focus-visible` perceptible | Verificado en keyboard pass |
| Estados | Loading, empty, error, disabled y success visibles | Por pantalla tocada |
| Formularios | Label real o `aria-label`; placeholder no es unico label | 100% en pantalla tocada |
| Botones | Icono lucide cuando existe; texto solo para comandos claros | 100% nuevos controles |
| Cards | No cards dentro de cards; radius contenido | Revisado en diff y screenshot |
| Tablas/listas | Responsive sin ocultar datos criticos | Mobile y desktop |
| Metricas | Jerarquia legible; valores no truncados sin tooltip/title | `/metricas` revisado |
| Motion | 150-220ms; respeta `prefers-reduced-motion` si se agrega movimiento nuevo | Sin motion decorativa pesada |
| Copy | No texto de instrucciones internas ni promesas no soportadas | Revision por pantalla |

## Gate P2: mejora posterior

| Area | Mejora | Razon |
| --- | --- | --- |
| Tipografia | Evaluar fuente de marca | No bloquea demo si system stack es legible |
| Data viz | Reemplazar listas por graficos cuando haya datos estables | Evitar graficos decorativos sin valor |
| Dark mode | Completar tokens dark si se soporta oficialmente | Actual hay tokens parciales |
| Motion polish | Microinteracciones en flujos no criticos | Posterior a accesibilidad |
| Asset cleanup | Retirar assets Vite/React no usados | Higiene visual |

## Checklist por pantalla

Antes de cerrar una pantalla:

```text
[ ] Ruta y rol objetivo definidos
[ ] No toca RBAC/API/clinica/PDF/jobs
[ ] Usa tokens o primitivas compartidas
[ ] No agrega hex hardcodeado en TSX
[ ] No agrega `style={{...}}` salvo valor dinamico justificado
[ ] Mobile 375px sin scroll horizontal accidental
[ ] Tablet 768px usable
[ ] Desktop 1440px con densidad adecuada
[ ] Focus visible en controles interactivos
[ ] Labels/aria en campos y botones icon-only
[ ] Estados loading/error/empty/deshabilitado revisados
[ ] Lint/typecheck/tests/build ejecutados o causa documentada
```

## Checklist global antes de demo comercial

```text
[ ] Login no muestra placeholders de configuracion en build productivo
[ ] Navbar y command centers consistentes por rol
[ ] `/metricas` cumple alcance por rol y presenta datos sin ambiguedad
[ ] Superadmin no parece tenant-clinico y no ejecuta operaciones inseguras desde UI
[ ] Suscripciones/Wompi muestran claramente demo/productivo/pendiente
[ ] PDF clinico y documentos no prometen descarga/share fuera del contrato vigente
[ ] Offline/notifications/command palette no se ven como prototipos
[ ] No quedan textos genericos tipo template SaaS
[ ] No se stagea `docs/GUIA_DESPLIEGUE_PRODUCCION.md`
```

## Evidencia minima exigida

Cada PR o rama visual debe adjuntar:

- Comandos ejecutados y resultado.
- `git status --short` final.
- Lista de archivos tocados.
- Screenshots o descripcion verificable de viewport si hubo cambios visuales.
- Deuda visual no resuelta.
- Riesgos P0/P1/P2.

## Excepciones permitidas

| Excepcion | Condicion |
| --- | --- |
| SVG de proveedor con colores oficiales | Debe estar aislado y no contaminar tokens |
| `style={{ width: dynamicPercent }}` | Permitido para progress bars y valores dinamicos |
| `style` en primitiva compartida | Permitido si encapsula tokens y reduce duplicacion |
| Color semantico externo | Permitido si se convierte luego en token (`--whatsapp`, etc.) |

## Criterio de rechazo

Se rechaza cualquier cambio que haga que VetIA parezca:

- Una landing generica.
- Un dashboard de demo sin datos reales.
- Una app de IA con gradientes morado/rosa por defecto.
- Una consola insegura que oculta alcance de rol.
- Una UI bonita pero mas lenta o menos accesible para trabajo clinico.
