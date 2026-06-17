import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { InvitacionesService } from '../../src/modules/tenant/invitaciones.service';
import { TenantService } from '../../src/modules/tenant/tenant.service';
import { SuscripcionesService } from '../../src/modules/saas/suscripciones.service';
import { NotificacionesService } from '../../src/modules/plataforma/notificaciones.service';
import { AuditoriaService } from '../../src/modules/plataforma/auditoria.service';
import { AuthUser } from '../../src/common/auth/auth-user.interface';
import { fakeFirebase } from './saas.fakes';

const admin: AuthUser = { uid: 'admin1', orgId: 'orgA', rol: 'admin', email: 'admin@x.com' };

function build(libres = 3) {
  const { fb, fs } = fakeFirebase();
  const tenant = {
    asignarMiembro: jest.fn(async () => ({ orgId: 'orgA', rol: 'vet' as const })),
    asignarMiembroV2: jest.fn(async (input: Record<string, unknown>) => ({
      orgId: input.orgId ?? 'orgA',
      rol: input.rol ?? 'vet',
      role: input.role,
      accountType: input.accountType,
      accountId: input.accountId,
      entidadId: input.entidadId,
      veterinariaId: input.veterinariaId,
      membershipId: input.membershipId ?? `m_${input.uid}`,
      planOwnerType: input.planOwnerType,
      planOwnerId: input.planOwnerId,
      vinculoTipo: input.vinculoTipo,
    })),
  } as unknown as TenantService;
  const subs = {
    asientosDisponibles: jest.fn(async () => ({ usados: 1, max: 1 + libres, libres })),
  } as unknown as SuscripcionesService;
  const notis = { notificarAdminsEntidad: jest.fn(async () => undefined) } as unknown as NotificacionesService;
  const auditoria = { registrar: jest.fn(async () => ({ id: 'log' })) } as unknown as AuditoriaService;
  const svc = new InvitacionesService(fb, tenant, subs, notis, auditoria);
  return { svc, tenant, notis, auditoria, fs };
}

async function crearInvitacionConScopeV2() {
  const ctx = build();
  const { token, invitacionId } = await ctx.svc.crear('orgA', 'vet@x.com', 'vet', admin);
  const path = `invitaciones/${invitacionId}`;
  const actual = ctx.fs.store.get(path) ?? {};
  ctx.fs.store.set(path, {
    ...actual,
    role: 'veterinario',
    accountType: 'veterinaria',
    accountId: 'account-server',
    entidadId: 'entidad-server',
    veterinariaId: 'veterinaria-server',
    planOwnerType: 'entidad',
    planOwnerId: 'plan-owner-server',
    vinculoTipo: 'staff',
  });
  return { ...ctx, token };
}

describe('InvitacionesService', () => {
  const OLD = process.env;
  beforeEach(() => {
    process.env = { ...OLD, INVITE_SECRET: 's3cr3t', INVITE_TTL_HORAS: '48' };
  });
  afterEach(() => {
    process.env = OLD;
  });

  it('crea un token persistido con expiracion ~48h cuando hay asientos', async () => {
    const { svc, fs } = build(2);
    const { token, expiraEn, invitacionId } = await svc.crear('orgA', 'vet@x.com', 'vet', admin);
    expect(token).toContain('.');
    expect(new Date(expiraEn).getTime()).toBeGreaterThan(Date.now());
    expect(fs.store.get(`invitaciones/${invitacionId}`)).toMatchObject({
      orgId: 'orgA',
      email: 'vet@x.com',
      rol: 'vet',
    });
  });

  it('rechaza si no hay asientos disponibles', async () => {
    const { svc } = build(0);
    await expect(svc.crear('orgA', 'vet@x.com', 'vet', admin)).rejects.toBeInstanceOf(BadRequestException);
  });

  it('R123: rechaza crear invitacion legacy con rol asistente', async () => {
    const { svc } = build(3);
    await expect(svc.crear('orgA', 'asistente@x.com', 'asistente' as never, admin)).rejects.toBeInstanceOf(
      BadRequestException,
    );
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

  it('aceptar crea el miembro cuando el email coincide', async () => {
    const { svc, tenant, notis } = build();
    const { token } = await svc.crear('orgA', 'vet@x.com', 'vet', admin);
    const res = await svc.aceptar(token, { uid: 'nuevoVet', email: 'vet@x.com' });
    expect(res.orgId).toBe('orgA');
    expect(tenant.asignarMiembro).toHaveBeenCalledWith('orgA', 'nuevoVet', 'vet');
    expect(notis.notificarAdminsEntidad).toHaveBeenCalled();
  });

  it('aceptar ignora role=superadmin enviado por cliente y conserva el rol de la invitacion', async () => {
    const { svc, tenant, token } = await crearInvitacionConScopeV2();
    const res = await svc.aceptar(token, { uid: 'nuevoVet', email: 'vet@x.com' }, { role: 'superadmin' });

    expect(res.rol).toBe('vet');
    expect(res.role).toBe('veterinario');
    expect(tenant.asignarMiembroV2).toHaveBeenCalledWith(
      expect.objectContaining({
        uid: 'nuevoVet',
        rol: 'vet',
        role: 'veterinario',
        accountId: 'account-server',
      }),
    );
  });

  it('R123: rechaza invitacion persistida con role=asistente', async () => {
    const { svc, fs, token } = await crearInvitacionConScopeV2();
    const [payloadB64] = token.split('.');
    const { id } = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as { id: string };
    fs.store.set(`invitaciones/${id}`, {
      ...(fs.store.get(`invitaciones/${id}`) ?? {}),
      role: 'asistente',
    });

    await expect(svc.aceptar(token, { uid: 'nuevoVet', email: 'vet@x.com' })).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('R122: rechaza invitacion persistida con role=sistema', async () => {
    const { svc, fs, token } = await crearInvitacionConScopeV2();
    const [payloadB64] = token.split('.');
    const { id } = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as { id: string };
    fs.store.set(`invitaciones/${id}`, {
      ...(fs.store.get(`invitaciones/${id}`) ?? {}),
      role: 'sistema',
    });

    await expect(svc.aceptar(token, { uid: 'nuevoVet', email: 'vet@x.com' })).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('aceptar ignora accountId enviado por cliente y conserva el de la invitacion', async () => {
    const { svc, token } = await crearInvitacionConScopeV2();
    const res = await svc.aceptar(token, { uid: 'nuevoVet', email: 'vet@x.com' }, { accountId: 'account-evil' });

    expect(res.accountId).toBe('account-server');
  });

  it('aceptar ignora entidadId enviado por cliente y conserva el de la invitacion', async () => {
    const { svc, token } = await crearInvitacionConScopeV2();
    const res = await svc.aceptar(token, { uid: 'nuevoVet', email: 'vet@x.com' }, { entidadId: 'entidad-evil' });

    expect(res.entidadId).toBe('entidad-server');
  });

  it('aceptar ignora veterinariaId enviado por cliente y conserva el de la invitacion', async () => {
    const { svc, token } = await crearInvitacionConScopeV2();
    const res = await svc.aceptar(token, { uid: 'nuevoVet', email: 'vet@x.com' }, { veterinariaId: 'veterinaria-evil' });

    expect(res.veterinariaId).toBe('veterinaria-server');
  });

  it('aceptar ignora planOwnerId enviado por cliente y conserva el de la invitacion', async () => {
    const { svc, token } = await crearInvitacionConScopeV2();
    const res = await svc.aceptar(token, { uid: 'nuevoVet', email: 'vet@x.com' }, { planOwnerId: 'plan-owner-evil' });

    expect(res.planOwnerId).toBe('plan-owner-server');
  });

  it('rechaza aceptar con email distinto al de la invitacion', async () => {
    const { svc } = build();
    const { token } = await svc.crear('orgA', 'vet@x.com', 'vet', admin);
    await expect(
      svc.aceptar(token, { uid: 'otro', email: 'otro@x.com' }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rechaza reutilizar un token ya aceptado', async () => {
    const { svc } = build();
    const { token } = await svc.crear('orgA', 'vet@x.com', 'vet', admin);
    await svc.aceptar(token, { uid: 'nuevoVet', email: 'vet@x.com' });
    await expect(
      svc.aceptar(token, { uid: 'otroVet', email: 'vet@x.com' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rechaza aceptar una invitacion expirada', async () => {
    process.env.INVITE_TTL_HORAS = '-1';
    const { svc } = build();
    const { token } = await svc.crear('orgA', 'vet@x.com', 'vet', admin);
    await expect(
      svc.aceptar(token, { uid: 'nuevoVet', email: 'vet@x.com' }),
    ).rejects.toThrow(/expiro/i);
  });

  it('revocar impide aceptar despues', async () => {
    const { svc } = build();
    const { token } = await svc.crear('orgA', 'vet@x.com', 'vet', admin);
    await svc.revocar(token, admin);
    await expect(
      svc.aceptar(token, { uid: 'nuevoVet', email: 'vet@x.com' }),
    ).rejects.toThrow(/revocad/i);
  });

  it('admin_veterinaria puede invitar veterinario solo a su veterinaria', async () => {
    const { svc, fs } = build(2);
    const adminVet: AuthUser = {
      uid: 'adminVet',
      email: 'admin.veterinaria@x.com',
      orgId: 'orgA',
      rol: 'admin',
      v: 2,
      role: 'admin_veterinaria',
      accountType: 'veterinaria',
      accountId: 'vetclin_1',
      veterinariaId: 'vetclin_1',
      entidadId: 'ent_1',
      membershipId: 'm_adminVet',
      planOwnerType: 'veterinaria',
      planOwnerId: 'vetclin_1',
    };

    const { invitacionId } = await svc.crearV2(
      {
        email: 'vet.nuevo@x.com',
        role: 'veterinario',
        veterinariaId: 'vetclin_evil',
        accountId: 'vetclin_evil',
      },
      adminVet,
    );

    expect(fs.store.get(`invitaciones/${invitacionId}`)).toMatchObject({
      orgId: 'orgA',
      rol: 'vet',
      role: 'veterinario',
      accountType: 'veterinaria',
      accountId: 'vetclin_1',
      veterinariaId: 'vetclin_1',
      planOwnerType: 'veterinaria',
      planOwnerId: 'vetclin_1',
    });
  });

  it('admin_veterinaria no puede invitar admin_veterinaria ni usuarios de otra sede', async () => {
    const { svc } = build(2);
    const adminVet: AuthUser = {
      uid: 'adminVet',
      orgId: 'orgA',
      rol: 'admin',
      v: 2,
      role: 'admin_veterinaria',
      accountType: 'veterinaria',
      accountId: 'vetclin_1',
      veterinariaId: 'vetclin_1',
      planOwnerType: 'veterinaria',
      planOwnerId: 'vetclin_1',
    };

    await expect(
      svc.crearV2({ email: 'otra@x.com', role: 'admin_veterinaria' }, adminVet),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });
});
