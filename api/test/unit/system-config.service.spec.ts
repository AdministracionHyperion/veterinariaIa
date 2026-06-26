import { SystemConfigService } from '../../src/modules/plataforma/system-config.service';
import { SYSTEM_CONFIG_DOC_ID } from '../../src/modules/plataforma/system-config';
import { fakeFirebase } from './saas.fakes';

describe('SystemConfigService', () => {
  const OLD_ENV = process.env;

  beforeEach(() => {
    process.env = { ...OLD_ENV };
    delete process.env.SENDGRID_API_KEY;
    delete process.env.EMAIL_HOST;
    delete process.env.EMAIL_USER;
    delete process.env.EMAIL_PASS;
    delete process.env.EMAIL_MOCK;
    delete process.env.WOMPI_PUBLIC_KEY;
    delete process.env.WOMPI_PRIVATE_KEY;
    delete process.env.WOMPI_EVENTS_SECRET;
    delete process.env.WOMPI_INTEGRITY_SECRET;
    delete process.env.IA_WORKER_URL;
  });

  afterAll(() => {
    process.env = OLD_ENV;
  });

  it('expone configuracion global segura sin secretos ni activar integraciones reales', async () => {
    process.env.NODE_ENV = 'production';
    process.env.QUEUE_DRIVER = 'cloudtasks';
    process.env.IA_WORKER_URL = 'https://worker.example.test/run';
    process.env.WOMPI_PUBLIC_KEY = 'public-key-present';
    process.env.WOMPI_PRIVATE_KEY = 'private-key-present';
    process.env.WOMPI_EVENTS_SECRET = 'events-secret-present';
    process.env.WOMPI_INTEGRITY_SECRET = 'integrity-secret-present';

    const { fb } = fakeFirebase();
    const view = await new SystemConfigService(fb).obtener();

    expect(view.defaults.consumoAlertaPorcentaje).toBe(80);
    expect(view.defaults.duracionMaximaAudioMinutos).toBe(10);
    expect(view.catalogoVacunasBase.length).toBeGreaterThan(0);
    expect(view.operational.schedulerAutoRunEnabled).toBe(false);
    expect(view.phase2.map((item) => item.id)).toEqual([
      'whatsapp_sms_automatico',
      'recordatorios_propietario',
      'mrr_dunning_dian',
      'ia_longitudinal',
      'instrucciones_alta_ia',
      'mapas_analitica_avanzada',
    ]);
    expect(view.phase2.every((item) => item.enabled === false)).toBe(true);
    expect(view.integrations.whatsapp).toEqual({
      mode: 'safe_link_only',
      realApiEnabled: false,
    });
    expect(view.integrations.wompi).toMatchObject({
      mode: 'server_side_tenant_config',
      checkoutGlobalEnabled: false,
      globalSecretsPresent: true,
    });
    expect(view.integrations.jobs).toMatchObject({
      queueDriver: 'cloudtasks',
      schedulerAutoRunEnabled: false,
      workerGuard: 'x-worker-secret',
      workerUrlConfigured: true,
    });
    expect(JSON.stringify(view)).not.toContain('private-key-present');
    expect(JSON.stringify(view)).not.toContain('events-secret-present');
    expect(JSON.stringify(view)).not.toContain('integrity-secret-present');
  });

  it('marca email como mock o disabled sin requerir proveedor real', async () => {
    process.env.NODE_ENV = 'test';
    process.env.EMAIL_MOCK = 'true';
    const { fb } = fakeFirebase();

    await expect(new SystemConfigService(fb).obtener()).resolves.toMatchObject({
      integrations: {
        email: {
          mode: 'mock',
          realProviderConfigured: false,
          mockAllowed: true,
        },
      },
    });

    process.env.EMAIL_MOCK = 'false';

    await expect(new SystemConfigService(fb).obtener()).resolves.toMatchObject({
      integrations: {
        email: {
          mode: 'disabled',
          realProviderConfigured: false,
        },
      },
    });
  });

  it('fusiona configuracion persistida permitida con defaults', async () => {
    const { fb, fs } = fakeFirebase();
    fs.store.set(`configuracion/${SYSTEM_CONFIG_DOC_ID}`, {
      consumoAlertaPorcentaje: 70,
      duracionMaximaAudioMinutos: 12,
      catalogoVacunasBase: [
        {
          codigo: 'perro-rabia-custom',
          especie: 'perro',
          nombre: 'Rabia custom',
          intervaloDias: 365,
          descripcion: 'Refuerzo anual custom.',
        },
      ],
      citaProximaHoras: 4,
      schedulerAutoRunEnabled: true,
      secretoInesperado: 'no-debe-salir',
    });

    const view = await new SystemConfigService(fb).obtener();

    expect(view.defaults).toMatchObject({
      suscripcionDiasPorVencer: 5,
      consumoAlertaPorcentaje: 70,
      duracionMaximaAudioMinutos: 12,
      citaProximaHoras: 4,
    });
    expect(view.catalogoVacunasBase).toEqual([
      expect.objectContaining({ codigo: 'perro-rabia-custom', nombre: 'Rabia custom' }),
    ]);
    expect(view.operational.schedulerAutoRunEnabled).toBe(true);
    expect(view.integrations.jobs.schedulerAutoRunEnabled).toBe(true);
    expect(JSON.stringify(view)).not.toContain('no-debe-salir');
  });

  it('actualiza solo campos permitidos y registra actor', async () => {
    const { fb, fs } = fakeFirebase();
    const view = await new SystemConfigService(fb).actualizar(
      {
        consumoAlertaPorcentaje: 75,
        duracionMaximaAudioMinutos: 15,
        catalogoVacunasBase: [
          {
            codigo: 'gato-rabia-custom',
            especie: 'gato',
            nombre: 'Rabia felina custom',
            intervaloDias: 365,
            descripcion: 'Refuerzo felino anual.',
          },
        ],
        schedulerAutoRunEnabled: true,
        otroCampo: 123,
      } as never,
      { uid: 'root', email: 'root@vetia.test', role: 'superadmin' },
    );

    const doc = fs.store.get(`configuracion/${SYSTEM_CONFIG_DOC_ID}`);
    expect(doc).toMatchObject({
      consumoAlertaPorcentaje: 75,
      duracionMaximaAudioMinutos: 15,
      catalogoVacunasBase: [
        expect.objectContaining({ codigo: 'gato-rabia-custom', nombre: 'Rabia felina custom' }),
      ],
      schedulerAutoRunEnabled: true,
      actualizadoPor: 'root',
      actualizadoPorEmail: 'root@vetia.test',
    });
    expect(doc).not.toHaveProperty('otroCampo');
    expect(view.defaults.consumoAlertaPorcentaje).toBe(75);
    expect(view.defaults.duracionMaximaAudioMinutos).toBe(15);
    expect(view.catalogoVacunasBase).toEqual([
      expect.objectContaining({ codigo: 'gato-rabia-custom', nombre: 'Rabia felina custom' }),
    ]);
    expect(view.operational.schedulerAutoRunEnabled).toBe(true);
  });

  it('sirve catalogo editable saneado para vacunas', async () => {
    const { fb, fs } = fakeFirebase();
    fs.store.set(`configuracion/${SYSTEM_CONFIG_DOC_ID}`, {
      catalogoVacunasBase: [
        {
          codigo: 'perro-rabia',
          especie: 'perro',
          nombre: 'Rabia',
          intervaloDias: 365,
          descripcion: 'Refuerzo anual.',
        },
        {
          codigo: 'perro-rabia',
          especie: 'perro',
          nombre: 'Duplicada',
          descripcion: 'No debe salir.',
        },
        { codigo: 'bad', especie: 'pez', nombre: 'Invalida', descripcion: 'No debe salir.' },
      ],
    });

    await expect(new SystemConfigService(fb).obtenerCatalogoVacunasBase()).resolves.toEqual([
      expect.objectContaining({ codigo: 'perro-rabia', nombre: 'Rabia' }),
    ]);
  });
});
