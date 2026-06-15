import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { InvitacionesService } from '../../src/modules/tenant/invitaciones.service';
import { TenantService } from '../../src/modules/tenant/tenant.service';
import { SuscripcionesService } from '../../src/modules/saas/suscripciones.service';
import { NotificacionesService } from '../../src/modules/plataforma/notificaciones.service';
import { AuthUser } from '../../src/common/auth/auth-user.interface';

const admin: AuthUser = { uid: 'admin1', orgId: 'orgA', rol: 'admin' };

function build(libres = 3) {
  const tenant = { asignarMiembro: jest.fn(async () => ({ orgId: 'orgA', rol: 'vet' as const })) } as unknown as TenantService;
  const subs = { asientosDisponibles: jest.fn(async () => ({ usados: 1, max: 1 + libres, libres })) } as unknown as SuscripcionesService;
  const notis = { notificarAdminsEntidad: jest.fn(async () => undefined) } as unknown as NotificacionesService;
  return { svc: new InvitacionesService(tenant, subs, notis), tenant, notis };
}

describe('InvitacionesService', () => {
  const OLD = process.env;
  beforeEach(() => {
    process.env = { ...OLD, INVITE_SECRET: 's3cr3t', INVITE_TTL_HORAS: '48' };
  });
  afterEach(() => {
    process.env = OLD;
  });

  it('crea un token con expiracion ~48h cuando hay asientos', async () => {
    const { svc } = build(2);
    const { token, expiraEn } = await svc.crear('orgA', 'vet@x.com', 'vet', admin);
    expect(token).toContain('.');
    expect(new Date(expiraEn).getTime()).toBeGreaterThan(Date.now());
  });

  it('rechaza si no hay asientos disponibles', async () => {
    const { svc } = build(0);
    await expect(svc.crear('orgA', 'vet@x.com', 'vet', admin)).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rechaza invitar a otra organizacion', async () => {
    const { svc } = build(3);
    await expect(svc.crear('orgB', 'vet@x.com', 'vet', admin)).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('verificar acepta un token valido y rechaza firma manipulada', async () => {
    const { svc } = build();
    const { token } = await svc.crear('orgA', 'vet@x.com', 'vet', admin);
    expect(svc.verificar(token).orgId).toBe('orgA');
    const [b64] = token.split('.');
    expect(() => svc.verificar(`${b64}.firmamala`)).toThrow(ForbiddenException);
  });

  it('rechaza token expirado (TTL negativo)', async () => {
    process.env.INVITE_TTL_HORAS = '-1';
    const { svc } = build();
    const { token } = await svc.crear('orgA', 'vet@x.com', 'vet', admin);
    expect(() => svc.verificar(token)).toThrow(/expir/i);
  });

  it('aceptar crea el miembro y notifica al admin', async () => {
    const { svc, tenant, notis } = build();
    const { token } = await svc.crear('orgA', 'vet@x.com', 'vet', admin);
    const res = await svc.aceptar(token, { uid: 'nuevoVet', email: 'vet@x.com' });
    expect(res.orgId).toBe('orgA');
    expect(tenant.asignarMiembro).toHaveBeenCalledWith('orgA', 'nuevoVet', 'vet');
    expect(notis.notificarAdminsEntidad).toHaveBeenCalledWith(
      'orgA',
      'invitacion_aceptada',
      expect.any(String),
      expect.any(String),
    );
  });
});
