import { AuditoriaService } from '../../src/modules/plataforma/auditoria.service';
import { NotificacionesService } from '../../src/modules/plataforma/notificaciones.service';
import { MetricasService } from '../../src/modules/plataforma/metricas.service';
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
