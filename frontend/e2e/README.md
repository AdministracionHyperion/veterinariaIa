# Tests E2E (Playwright)

Los e2e viven acá (fuera de `src/`) y los corre Playwright, no Vitest.

## Cómo correrlos

```bash
# 1) Instalar los navegadores (una sola vez). Necesita espacio en disco y red.
npm run e2e:install

# 2) Correr los e2e (levanta solo el dev server de Vite automáticamente)
npm run e2e
```

## Specs

- `smoke.spec.ts`: **ejecutable sin backend**. Verifica que la app redirige a
  `/login` y renderiza la pantalla de acceso. No necesita Firebase ni Gemini.
- `flujo-principal.spec.ts`: flujo completo (login → crear paciente → consulta con
  audio → aprobar → PDF). Está marcado como `test.fixme` porque necesita infra:
  - Emulador de Firebase (Auth + Firestore + Storage) y apuntar el front a él.
  - Bypass del popup de Google (usuario de prueba / `signInWithCustomToken`).
  - Mock de Gemini con `page.route('**/generativelanguage.googleapis.com/**', ...)`.

  Cuando esa infra esté disponible, quitar el `.fixme` para activarlo.

## Notas del entorno

En este entorno de desarrollo los navegadores de Playwright pueden no poder
instalarse (espacio en disco / red restringida). La config y los specs quedan listos
para que el CI (otro agente) los invoque con `npm run e2e` una vez que `e2e:install`
funcione.
