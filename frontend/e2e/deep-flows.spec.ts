import { expect, test, type Page, type Route } from '@playwright/test';
import { loginE2E } from './helpers/auth';
import { ME_ADMIN_ENTIDAD, ME_SUPERADMIN, ME_VETERINARIO } from './helpers/me-profiles';
import type { MeProfile } from '../src/features/tenant/api';

async function loginAndMockMe(page: Page, profile: Omit<MeProfile, 'uid'>): Promise<void> {
  const mePromise = page.waitForResponse(
    (r) => r.url().includes('/v1/me') && r.request().method() === 'GET' && r.ok(),
    { timeout: 15_000 },
  );
  await loginE2E(page);
  const realMe = (await (await mePromise).json()) as MeProfile;
  const mocked: MeProfile = { ...profile, uid: realMe.uid, email: realMe.email ?? profile.email };

  await page.route('**/v1/me', async (route) => {
    if (route.request().method() !== 'GET') return route.continue();
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(mocked) });
  });
  await page.route('**/v1/notificaciones**', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) }),
  );
  await page.reload();
}

async function json(route: Route, body: unknown, status = 200): Promise<void> {
  await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
}

test.describe('E2E profundos mockeados P1.7/P2', () => {
  test('agenda atiende cita y crea consulta manual asociada', async ({ page }) => {
    test.setTimeout(90_000);
    await loginAndMockMe(page, ME_VETERINARIO);

    const paciente = {
      id: 'pac-e2e',
      nombre: 'Max Manual E2E',
      especie: 'canino',
      propietario: { nombre: 'Dueno E2E', telefono: '3001234567', email: 'dueno@example.test' },
    };
    const cita = {
      id: 'cita-e2e',
      titulo: 'Control Max Manual E2E',
      fecha: new Date().toISOString(),
      estado: 'programada',
      pacienteId: 'pac-e2e',
      pacienteNombre: 'Max Manual E2E',
      motivo: 'Control general',
    };
    let consultaPatch: Record<string, unknown> | null = null;

    await page.route('**/v1/pacientes**', async (route) => {
      const { pathname } = new URL(route.request().url());
      if (route.request().method() === 'GET' && pathname === '/v1/pacientes') return json(route, [paciente]);
      if (route.request().method() === 'GET' && pathname === '/v1/pacientes/pac-e2e') return json(route, paciente);
      return route.continue();
    });
    await page.route('**/v1/citas**', async (route) => {
      const { pathname } = new URL(route.request().url());
      if (route.request().method() === 'GET' && pathname === '/v1/citas') return json(route, [cita]);
      if (route.request().method() === 'PATCH' && pathname === '/v1/citas/cita-e2e/estado') {
        return json(route, { ...cita, estado: 'en_atencion' });
      }
      return route.continue();
    });
    await page.route('**/v1/consultas**', async (route) => {
      const { pathname, search } = new URL(route.request().url());
      if (route.request().method() === 'GET' && pathname === '/v1/consultas' && search.includes('pacienteId=')) {
        return json(route, []);
      }
      if (route.request().method() === 'POST' && pathname === '/v1/consultas') {
        expect(route.request().postDataJSON()).toMatchObject({ pacienteId: 'pac-e2e', citaId: 'cita-e2e' });
        return json(route, { id: 'cons-manual-e2e', pacienteId: 'pac-e2e', estado: 'borrador' });
      }
      if (route.request().method() === 'POST' && pathname === '/v1/consultas/cons-manual-e2e/hc') {
        return json(route, { numeroHC: 'HC-E2E-001' });
      }
      if (route.request().method() === 'PATCH' && pathname === '/v1/consultas/cons-manual-e2e') {
        consultaPatch = route.request().postDataJSON() as Record<string, unknown>;
        return json(route, { ok: true });
      }
      if (route.request().method() === 'GET' && pathname === '/v1/consultas/cons-manual-e2e') {
        return json(route, {
          id: 'cons-manual-e2e',
          pacienteId: 'pac-e2e',
          fechaHora: new Date().toISOString(),
          creadoEn: new Date().toISOString(),
          estado: 'borrador',
          ...(consultaPatch ?? {}),
        });
      }
      return route.continue();
    });

    await page.goto('/agenda');
    await expect(page.getByRole('listitem').getByText('Max Manual E2E')).toBeVisible();
    await page.getByRole('button', { name: /Atender \/ Crear consulta/i }).click();
    await expect(page).toHaveURL(/\/pacientes\/pac-e2e\/consultas\/nueva\?citaId=cita-e2e/);

    await page.getByRole('button', { name: /^Consulta manual$/i }).click();
    await page.getByLabel('Motivo').fill('Control manual');
    await page.getByLabel('Peso kg').fill('12.5');
    await page.getByLabel('Subjetivo').fill('Propietario reporta apetito normal.');
    await page.getByLabel('Objetivo').fill('Paciente alerta.');
    await page.getByLabel('Analisis').fill('Evolucion favorable.');
    await page.getByLabel('Plan').fill('Control en 15 dias.');
    await page.getByRole('button', { name: /Guardar borrador manual/i }).click();

    await expect(page).toHaveURL(/\/pacientes\/pac-e2e\/consultas\/cons-manual-e2e/);
    expect(consultaPatch).toMatchObject({
      motivo: 'Control manual',
      estado: 'borrador',
      signosVitales: { peso: 12.5 },
      soap: { generadoPorIA: false, plan: 'Control en 15 dias.' },
    });
  });

  test('admin entidad edita perfil, crea sede y guarda estado de una sede', async ({ page }) => {
    test.setTimeout(90_000);
    await loginAndMockMe(page, ME_ADMIN_ENTIDAD);

    const entidad = { id: 'ent-e2e', nombre: 'Entidad E2E', tipo: 'cadena', ciudad: 'Bogota', estado: 'activa' };
    const sede = {
      id: 'vet-e2e',
      nombre: 'Sede Norte E2E',
      ciudad: 'Bogota',
      estado: 'activa',
      entidadId: 'ent-e2e',
      planOwnerType: 'entidad',
      planOwnerId: 'ent-e2e',
      accountType: 'veterinaria',
      accountId: 'vet-e2e',
    };
    let entidadPatch: unknown = null;
    let sedeCreate: unknown = null;
    let sedePatch: unknown = null;

    await page.route('**/v1/backoffice/**', async (route) => {
      const { pathname } = new URL(route.request().url());
      const method = route.request().method();
      if (method === 'GET' && pathname === '/v1/backoffice/entidad') return json(route, entidad);
      if (method === 'PATCH' && pathname === '/v1/backoffice/entidad') {
        entidadPatch = route.request().postDataJSON();
        return json(route, { ...entidad, ...(entidadPatch as object) });
      }
      if (method === 'GET' && pathname === '/v1/backoffice/veterinarias') return json(route, [sede]);
      if (method === 'POST' && pathname === '/v1/backoffice/veterinarias') {
        sedeCreate = route.request().postDataJSON();
        return json(route, { ...sede, id: 'vet-nueva-e2e', ...(sedeCreate as object) });
      }
      if (method === 'PATCH' && pathname === '/v1/backoffice/veterinarias/vet-e2e') {
        sedePatch = route.request().postDataJSON();
        return json(route, { ...sede, ...(sedePatch as object) });
      }
      if (method === 'GET' && pathname === '/v1/backoffice/miembros') return json(route, []);
      if (method === 'GET' && pathname === '/v1/backoffice/consumos') return json(route, []);
      return route.continue();
    });
    await page.route('**/v1/solicitudes-tecnicas**', (route) => json(route, []));

    await page.goto('/entidad');
    await expect(page.getByRole('heading', { name: /Vista entidad/i })).toBeVisible();
    await page.getByRole('tab', { name: /Entidad.*Perfil/i }).click();
    await page.getByLabel('Nombre de la entidad').fill('Entidad E2E Editada');
    await page.getByRole('button', { name: /Guardar entidad/i }).click();
    await expect.poll(() => entidadPatch).toMatchObject({ nombre: 'Entidad E2E Editada' });

    await page.getByRole('tab', { name: /Operaci.n.*Sedes/i }).click();
    await page.getByLabel('Nombre de nueva sede').fill('Sede Sur E2E');
    await page.getByLabel('Ciudad de nueva sede').fill('Cali');
    await page.getByRole('button', { name: /Crear sede/i }).click();
    await expect.poll(() => sedeCreate).toMatchObject({ nombre: 'Sede Sur E2E', ciudad: 'Cali' });

    await page.getByLabel('Nombre de sede Sede Norte E2E').fill('Sede Norte 24h E2E');
    await page.getByRole('button', { name: /Guardar sede Sede Norte E2E/i }).click();
    await expect.poll(() => sedePatch).toMatchObject({ nombre: 'Sede Norte 24h E2E', estado: 'activa' });
  });

  test('superadmin guarda configuracion global y CRUD basico global', async ({ page }) => {
    test.setTimeout(90_000);
    await loginAndMockMe(page, ME_SUPERADMIN);

    let configPatch: unknown = null;
    let entidadCreate: unknown = null;
    let sedeCreate: unknown = null;

    await page.route('**/v1/sistema/configuracion', async (route) => {
      const body = {
        defaults: {
          suscripcionDiasPorVencer: 5,
          suscripcionDiasGracia: 5,
          consumoAlertaPorcentaje: 80,
          sesionInactivaHoras: 8,
          citaProximaHoras: 2,
          citaDiaAnteriorHoras: 24,
          vacunasVentanaProximaDias: 30,
          invitacionTtlHoras: 48,
        },
        operational: { schedulerAutoRunEnabled: false },
        integrations: {
          email: { mode: 'disabled', realProviderConfigured: false, mockAllowed: true },
          whatsapp: { mode: 'safe_link_only', realApiEnabled: false },
          wompi: { mode: 'server_side_tenant_config', checkoutGlobalEnabled: false, globalSecretsPresent: false, baseUrl: 'https://sandbox.wompi.co/v1' },
          jobs: { queueDriver: 'inmemory', schedulerAutoRunEnabled: false, workerGuard: 'x-worker-secret', workerUrlConfigured: false },
        },
        phase2: [{ id: 'mrr_dunning_dian', label: 'MRR, dunning y DIAN', status: 'deferred_external', enabled: false, summary: 'Fiscal externo.', guard: 'No activar sin aprobacion.' }],
        notes: [],
      };
      if (route.request().method() === 'PATCH') {
        configPatch = route.request().postDataJSON();
        return json(route, { ...body, defaults: { ...body.defaults, ...(configPatch as object) } });
      }
      return json(route, body);
    });
    await page.route('**/v1/planes', (route) => json(route, []));
    await page.route('**/v1/pagos', (route) => json(route, []));
    await page.route('**/v1/solicitudes-tecnicas**', (route) => json(route, []));
    await page.route('**/v1/backoffice/**', async (route) => {
      const { pathname } = new URL(route.request().url());
      const method = route.request().method();
      if (method === 'GET' && pathname === '/v1/backoffice/entidades') {
        return json(route, [{ id: 'ent-e2e', nombre: 'Entidad E2E', tipo: 'cadena', ciudad: 'Bogota', estado: 'activa' }]);
      }
      if (method === 'POST' && pathname === '/v1/backoffice/entidades') {
        entidadCreate = route.request().postDataJSON();
        return json(route, { id: 'ent-new-e2e', ...(entidadCreate as object), estado: 'activa' });
      }
      if (method === 'GET' && pathname === '/v1/backoffice/veterinarias') return json(route, []);
      if (method === 'POST' && pathname === '/v1/backoffice/veterinarias') {
        sedeCreate = route.request().postDataJSON();
        return json(route, { id: 'vet-new-e2e', ...(sedeCreate as object), estado: 'activa' });
      }
      if (method === 'GET' && pathname === '/v1/backoffice/miembros') return json(route, []);
      if (method === 'GET' && pathname === '/v1/backoffice/consumos') return json(route, []);
      if (method === 'GET' && pathname === '/v1/backoffice/suscripciones') return json(route, []);
      if (method === 'GET' && pathname === '/v1/backoffice/auditoria') return json(route, []);
      return route.continue();
    });

    await page.goto('/configuracion');
    await page.getByLabel(/Alerta consumo/i).fill('75');
    await page.getByLabel(/Scheduler auto-run declarado/i).check();
    await page.getByRole('button', { name: /Guardar configuracion/i }).click();
    await expect.poll(() => configPatch).toMatchObject({ consumoAlertaPorcentaje: 75, schedulerAutoRunEnabled: true });
    await expect(page.getByText(/MRR, dunning y DIAN/i)).toBeVisible();

    await page.goto('/admin?panel=entidades');
    await page.getByLabel(/Nombre entidad global/i).fill('Entidad Nueva E2E');
    await page.getByLabel(/Tipo entidad global/i).selectOption('ong');
    await page.getByRole('button', { name: /^Crear entidad$/i }).click();
    await expect.poll(() => entidadCreate).toMatchObject({ nombre: 'Entidad Nueva E2E', tipo: 'ong' });

    await page.goto('/admin?panel=veterinarias');
    await page.getByLabel(/Entidad objetivo sede/i).selectOption('ent-e2e');
    await page.getByLabel(/Nombre sede global/i).fill('Sede Global E2E');
    await page.getByLabel(/Ciudad sede global/i).fill('Medellin');
    await page.getByRole('button', { name: /^Crear sede$/i }).click();
    await expect.poll(() => sedeCreate).toMatchObject({ entidadId: 'ent-e2e', nombre: 'Sede Global E2E' });
  });
});
