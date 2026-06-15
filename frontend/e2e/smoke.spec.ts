import { test, expect } from '@playwright/test';

// Smoke E2E: la SPA monta y la pantalla de login (publica) se renderiza. Es el esqueleto
// para los flujos criticos del PDF (§8.2): onboarding, ciclo clinico, consumo, Wompi, etc.
// Esos flujos requieren Auth/Firestore reales o el emulador; se ejecutan en CI/local con
// el entorno levantado. Este smoke valida arranque sin depender de credenciales.
test('la app carga y redirige a login cuando no hay sesión', async ({ page }) => {
  await page.goto('/');
  // ProtectedRoute -> redirige a /login si no hay usuario.
  await expect(page).toHaveURL(/login/);
  await expect(page.getByRole('button', { name: /Iniciar sesión con Google/i })).toBeVisible();
});

test('la pantalla de login muestra la propuesta de valor', async ({ page }) => {
  await page.goto('/login');
  await expect(page.getByText(/historia clínica/i)).toBeVisible();
});

test('el login ofrece email+password, Google y recuperación (PDF 07.A)', async ({ page }) => {
  await page.goto('/login');
  await expect(page.getByLabel('Correo electrónico')).toBeVisible();
  await expect(page.getByLabel('Contraseña')).toBeVisible();
  await expect(page.getByRole('button', { name: /Iniciar sesión$/i })).toBeVisible();
  await expect(page.getByRole('button', { name: /Iniciar sesión con Google/i })).toBeVisible();
  await expect(page.getByRole('button', { name: /Olvidaste tu contraseña/i })).toBeVisible();
  // alterna a registro
  await page.getByRole('button', { name: /Crear una cuenta/i }).click();
  await expect(page.getByRole('button', { name: /Crear cuenta/i })).toBeVisible();
});

// NOTA: los flujos clínicos completos (audio->SOAP->aprobar->PDF, consumo 80->100, agenda,
// vacunas) requieren Auth/Firestore reales o el emulador (necesita Java) + la API arriba.
// Se ejecutan en CI/local con el stack levantado; aqui validamos arranque y auth UI.

