import { test, expect } from '@playwright/test';

// Flujo principal completo: login -> crear paciente -> nueva consulta con audio ->
// ver detalle -> aprobar -> generar PDF.
//
// Esta marcado como `fixme` a proposito: requiere infra que NO esta disponible en
// el entorno de CI por defecto (Firebase Auth real + Firestore + Storage + Gemini).
// Para correrlo de verdad hay que:
//   1) Levantar el emulador de Firebase (auth, firestore, storage) y apuntar el front
//      a el (connectAuthEmulator/connectFirestoreEmulator en lib/firebase, via env).
//   2) Inyectar un usuario de prueba (bypass del popup de Google) o usar signInWithCustomToken.
//   3) Mockear las llamadas a Gemini con page.route('**/generativelanguage.googleapis.com/**').
// Ver e2e/README.md para el detalle. Cuando esa infra exista, quitar el .fixme.
test.fixme('crear paciente, consulta con audio, aprobar y generar PDF', async ({ page }) => {
  // 1) Login (con sesion ya inyectada via emulador)
  await page.goto('/');
  await expect(page).toHaveURL(/\//);

  // 2) Crear paciente
  await page.goto('/pacientes/nuevo');
  await page.getByLabel(/Nombre/i).first().fill('Firulais E2E');
  // ...completar especie, sexo, propietario...
  await page.getByRole('button', { name: /Guardar/i }).click();

  // 3) Nueva consulta con audio (mockear getUserMedia + MediaRecorder y Gemini)
  // await page.route('**/generativelanguage.googleapis.com/**', (route) => route.fulfill({ json: {...} }));

  // 4) Ver detalle -> debe aparecer la nota SOAP
  await expect(page.getByText(/Nota Médica SOAP/i)).toBeVisible();

  // 5) Aprobar
  await page.getByRole('button', { name: /Aprobar Consulta/i }).click();

  // 6) Generar/descargar PDF
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: /Descargar PDF/i }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/\.pdf$/);
});
