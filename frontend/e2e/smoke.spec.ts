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
