import { AuditoriaService } from '../../src/modules/plataforma/auditoria.service';
import { NotificacionesService } from '../../src/modules/plataforma/notificaciones.service';
import { MetricasService } from '../../src/modules/plataforma/metricas.service';
import {
  SystemJobsService,
  jobEventKey,
  planificarCitaJobs,
  planificarSuscripcionJobs,
  planificarVacunaJobs,
} from '../../src/modules/plataforma/system-jobs.service';
import { AuthUser } from '../../src/common/auth/auth-user.interface';
import { fakeFirebase } from './saas.fakes';

const admin: AuthUser = { uid: 'a1', orgId: 'orgA', rol: 'admin' };
const vet: AuthUser = { uid: 'v1', orgId: 'orgA', rol: 'vet' };
const superadmin: AuthUser = { uid: 'root', rol: 'superadmin' };

describe('AuditoriaService', () => {
  it('registra un evento con actor/orgId/recurso y retencion', async () => {
    const { fb, fs } = fakeFirebase();
    const svc = new AuditoriaService(fb);
    const { id } = await svc.registrar({ accion: 'historia.aprobar', actorUid: 'v1', orgId: 'orgA', recurso: 'c1' });
    const doc = fs.store.get(`auditoria/${id}`);
    expect(doc).toMatchObject({ accion: 'historia.aprobar', actorUid: 'v1', orgId: 'orgA', recurso: 'c1' });
    expect(doc!.retencionHasta).toBeDefined();
  });

  it('listar: admin ve su org; vet no superadmin sin org no ve', async () => {
    const { fb, fs } = fakeFirebase();
    fs.store.set('auditoria/l1', { accion: 'login', orgId: 'orgA' });
    fs.store.set('auditoria/l2', { accion: 'login', orgId: 'orgB' });
    const svc = new AuditoriaService(fb);
    const delAdmin = await svc.listar(admin);
    expect(delAdmin.every((d) => (d as Record<string, unknown>).orgId === 'orgA')).toBe(true);
    const delSuper = await svc.listar(superadmin);
    expect(delSuper.length).toBe(2);
  });
});

describe('NotificacionesService', () => {
  it('crea notificacion para el destinatario correcto y la lista', async () => {
    const { fb } = fakeFirebase();
    const svc = new NotificacionesService(fb);
    await svc.crear({ destinatarioUid: 'v1', orgId: 'orgA', tipo: 'consumo_80', titulo: '80%', cuerpo: 'ojo' });
    const delVet = await svc.listar(vet);
    expect(delVet.length).toBe(1);
    const deOtro = await svc.listar({ uid: 'otro', rol: 'vet' });
    expect(deOtro.length).toBe(0);
  });

  it('marcarLeida solo afecta la del destinatario', async () => {
    const { fb, fs } = fakeFirebase();
    const svc = new NotificacionesService(fb);
    const { id } = await svc.crear({ destinatarioUid: 'v1', tipo: 'bienvenida', titulo: 'hola', cuerpo: 'x' });
    await svc.marcarLeida(id, vet);
    expect(fs.store.get(`notificaciones/${id}`)).toMatchObject({ leida: true });
  });
});

describe('MetricasService', () => {
  it('alcance individual para vet; entidad para admin; global para superadmin', async () => {
    const { fb, fs } = fakeFirebase();
    fs.store.set('pacientes/p1', { orgId: 'orgA', veterinarioId: 'v1' });
    fs.store.set('pacientes/p2', { orgId: 'orgA', veterinarioId: 'otro' });
    fs.store.set('pacientes/p3', { orgId: 'orgB', veterinarioId: 'z' });
    const svc = new MetricasService(fb);

    const mVet = await svc.resumen(vet);
    expect(mVet.alcance).toBe('individual');
    expect(mVet.pacientes).toBe(1);

    const mAdmin = await svc.resumen(admin);
    expect(mAdmin.alcance).toBe('entidad');
    expect(mAdmin.pacientes).toBe(2);

    const mSuper = await svc.resumen(superadmin);
    expect(mSuper.alcance).toBe('global');
    expect(mSuper.pacientes).toBe(3);
  });
});

describe('SystemJobsService', () => {
  const hoy = new Date('2026-06-17T12:00:00Z');

  it('construye claves idempotentes estables por evento/recurso/periodo', () => {
    expect(jobEventKey('cita_proximas_2h', 'cita/1', '2026-06-17T13')).toBe(
      'cita_proximas_2h_cita_1_2026-06-17T13',
    );
  });

  it('planifica suscripciones, citas y vacunas sin enviar canales externos', () => {
    expect(
      planificarSuscripcionJobs(
        [
          { id: 'sub1', estado: 'activa', vigenteHasta: '2026-06-18T00:00:00Z', orgId: 'orgA' },
          { id: 'sub2', estado: 'vencida', vigenteHasta: '2026-06-01T00:00:00Z', orgId: 'orgA' },
          { id: 'sub3', estado: 'trial_activa', trialHasta: '2026-06-01T00:00:00Z', orgId: 'orgA' },
        ],
        hoy,
      ).map((e) => e.kind),
    ).toEqual(['suscripcion_por_vencer', 'suscripcion_bloqueada_mora', 'trial_finalizado']);

    expect(
      planificarCitaJobs(
        [{ id: 'c1', estado: 'programada', fecha: '2026-06-17T13:30:00Z', veterinarioId: 'v1' }],
        hoy,
      )[0].kind,
    ).toBe('cita_proximas_2h');

    expect(
      planificarVacunaJobs(
        [{ id: 'v1', nombre: 'Rabia', proximaDosis: '2026-06-10T00:00:00Z', veterinarioId: 'vet1' }],
        hoy,
      ).map((e) => e.kind),
    ).toEqual(['vacuna_vencida', 'vacunas_resumen_semanal']);
  });

  it('ejecuta jobs de sistema de forma idempotente', async () => {
    const { fb, fs } = fakeFirebase();
    const notificaciones = new NotificacionesService(fb);
    const auditoria = new AuditoriaService(fb);
    const jobs = new SystemJobsService(fb, notificaciones, auditoria);

    fs.store.set('suscripciones/sub-vencida', {
      estado: 'vencida',
      vigenteHasta: '2026-06-01T00:00:00Z',
      orgId: 'orgA',
      veterinarioId: 'vet1',
    });
    fs.store.set('suscripciones/sub-trial', {
      estado: 'trial_activa',
      trialHasta: '2026-06-01T00:00:00Z',
      orgId: 'orgA',
      veterinarioId: 'vet1',
    });
    fs.store.set('citas/cita1', {
      estado: 'programada',
      fecha: '2026-06-17T13:00:00Z',
      orgId: 'orgA',
      veterinarioId: 'vet1',
    });
    fs.store.set('vacunas/vacuna1', {
      nombre: 'Rabia',
      proximaDosis: '2026-06-10T00:00:00Z',
      orgId: 'orgA',
      veterinarioId: 'vet1',
    });

    const first = await jobs.ejecutar(hoy);
    const second = await jobs.ejecutar(hoy);

    expect(first.created).toBeGreaterThan(0);
    expect(second.created).toBe(0);
    expect(second.skipped).toBeGreaterThan(0);
    expect(fs.store.get('suscripciones/sub-vencida')).toMatchObject({ estado: 'bloqueada_mora' });
    expect(fs.store.get('suscripciones/sub-trial')).toMatchObject({ estado: 'bloqueado_fin_trial' });
    expect([...fs.store.keys()].filter((k) => k.startsWith('jobEventos/'))).toHaveLength(first.events.length);
    expect([...fs.store.keys()].filter((k) => k.startsWith('notificaciones/'))).toHaveLength(
      first.events.filter((e) => e.destinatarioUid).length,
    );
    const auditorias = [...fs.store.values()].filter((v) => v.accion === 'job.sistema');
    expect(auditorias).toHaveLength(first.events.length);
    expect([...fs.store.values()].some((v) => v.accion === 'cuenta.bloquear')).toBe(true);
  });
});
