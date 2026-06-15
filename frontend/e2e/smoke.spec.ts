import { test, expect } from '@playwright/test';

// Smoke e2e: sin autenticar, la app debe redirigir a /login y mostrar el login.
// Esto NO necesita backend (Firebase no resuelve usuario -> ProtectedRoute redirige),
// asi que es 100% ejecutable con solo el dev server.
test('redirige a /login y muestra la pantalla de acceso', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByText('Bienvenido de nuevo')).toBeVisible();
  await expect(page.getByRole('button', { name: /Iniciar sesión con Google/i })).toBeVisible();
});
