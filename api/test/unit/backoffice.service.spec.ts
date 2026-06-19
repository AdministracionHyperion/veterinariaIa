import { ForbiddenException } from '@nestjs/common';
import { AuthUser } from '../../src/common/auth/auth-user.interface';
import { COLLECTIONS } from '../../src/common/firebase/collections';
import { AuditoriaService } from '../../src/modules/plataforma/auditoria.service';
import { NotificacionesService } from '../../src/modules/plataforma/notificaciones.service';
import { BackofficeService } from '../../src/modules/tenant/backoffice.service';
import { TenantService } from '../../src/modules/tenant/tenant.service';
import { fakeFirebase } from './saas.fakes';

const adminEntidad: AuthUser = {
  uid: 'adminEnt',
  email: 'admin.entidad@x.com',
  orgId: 'orgA',
  rol: 'admin',
  role: 'admin_entidad',
  accountType: 'entidad',
  accountId: 'ent_1',
  entidadId: 'ent_1',
  planOwnerType: 'entidad',
  planOwnerId: 'ent_1',
};

const adminVeterinaria: AuthUser = {
  uid: 'adminVet',
  email: 'admin.veterinaria@x.com',
  orgId: 'orgA',
  rol: 'admin',
  role: 'admin_veterinaria',
  accountType: 'veterinaria',
  accountId: 'vetclin_1',
  entidadId: 'ent_1',
  veterinariaId: 'vetclin_1',
  planOwnerType: 'entidad',
  planOwnerId: 'ent_1',
};

const superadmin: AuthUser = {
  uid: 'root',
  email: 'root@vetia.test',
  rol: 'superadmin',
  role: 'superadmin',
};

const veterinario: AuthUser = {
  uid: 'vet1',
  email: 'vet1@x.com',
  orgId: 'orgA',
  rol: 'vet',
  role: 'veterinario',
  accountType: 'veterinaria',
  accountId: 'vetclin_1',
  entidadId: 'ent_1',
  veterinariaId: 'vetclin_1',
  planOwnerType: 'entidad',
  planOwnerId: 'ent_1',
};

function build() {
  const { fb, fs } = fakeFirebase();
  const auth = {
    getUser: jest.fn(async () => ({ customClaims: {} })),
    setCustomUserClaims: jest.fn(async () => undefined),
    updateUser: jest.fn(async () => undefined),
  };
  (fb as unknown as { auth: typeof auth }).auth = auth;

  fs.store.set(`${COLLECTIONS.entidades}/ent_1`, {
    nombre: 'Entidad Norte',
    estado: 'activa',
    planOwnerId: 'ent_1',
  });
  fs.store.set(`${COLLECTIONS.entidades}/ent_2`, {
    nombre: 'Entidad Sur',
    estado: 'activa',
    planOwnerId: 'ent_2',
  });
  fs.store.set(`${COLLECTIONS.veterinarias}/vetclin_1`, {
    nombre: 'Clinica Norte',
    orgId: 'orgA',
    legacyOrgId: 'orgA',
    entidadId: 'ent_1',
    planOwnerType: 'entidad',
    planOwnerId: 'ent_1',
    accountId: 'vetclin_1',
    estado: 'activa',
  });
  fs.store.set(`${COLLECTIONS.veterinarias}/vetclin_2`, {
    nombre: 'Clinica Sur',
    orgId: 'orgB',
    legacyOrgId: 'orgB',
    entidadId: 'ent_2',
    planOwnerType: 'entidad',
    planOwnerId: 'ent_2',
    accountId: 'vetclin_2',
    estado: 'activa',
  });
  fs.store.set(`${COLLECTIONS.miembros}/m_admin_ent`, {
    uid: 'adminEnt',
    email: 'admin.entidad@x.com',
    orgId: 'orgA',
    rol: 'admin',
    role: 'admin_entidad',
    accountType: 'entidad',
    accountId: 'ent_1',
    entidadId: 'ent_1',
    planOwnerType: 'entidad',
    planOwnerId: 'ent_1',
    estado: 'activo',
  });
  fs.store.set(`${COLLECTIONS.miembros}/m_admin_vet`, {
    uid: 'adminVet',
    email: 'admin.veterinaria@x.com',
    orgId: 'orgA',
    rol: 'admin',
    role: 'admin_veterinaria',
    accountType: 'veterinaria',
    accountId: 'vetclin_1',
    entidadId: 'ent_1',
    veterinariaId: 'vetclin_1',
    planOwnerType: 'entidad',
    planOwnerId: 'ent_1',
    estado: 'activo',
  });
  fs.store.set(`${COLLECTIONS.miembros}/m_vet1`, {
    uid: 'vet1',
    email: 'vet1@x.com',
    orgId: 'orgA',
    rol: 'vet',
    role: 'veterinario',
    accountType: 'veterinaria',
    accountId: 'vetclin_1',
    entidadId: 'ent_1',
    veterinariaId: 'vetclin_1',
    planOwnerType: 'entidad',
    planOwnerId: 'ent_1',
    estado: 'activo',
  });
  fs.store.set(`${COLLECTIONS.miembros}/m_vet2`, {
    uid: 'vet2',
    email: 'vet2@x.com',
    orgId: 'orgB',
    rol: 'vet',
    role: 'veterinario',
    accountType: 'veterinaria',
    accountId: 'vetclin_2',
    entidadId: 'ent_2',
    veterinariaId: 'vetclin_2',
    planOwnerType: 'entidad',
    planOwnerId: 'ent_2',
    estado: 'activo',
  });
  fs.store.set(`${COLLECTIONS.consumos}/vet1_2026-06`, {
    scopeId: 'vet1',
    orgId: 'orgA',
    entidadId: 'ent_1',
    veterinariaId: 'vetclin_1',
    veterinarioId: 'vet1',
    periodo: '2026-06',
    usados: 8,
    limite: 10,
  });
  fs.store.set(`${COLLECTIONS.consumos}/vet2_2026-06`, {
    scopeId: 'vet2',
    orgId: 'orgB',
    entidadId: 'ent_2',
    veterinariaId: 'vetclin_2',
    veterinarioId: 'vet2',
    periodo: '2026-06',
    usados: 3,
    limite: 10,
  });
  fs.store.set(`${COLLECTIONS.auditoria}/logA`, {
    accion: 'miembro.desactivar',
    actorUid: 'adminVet',
    orgId: 'orgA',
  });
  fs.store.set(`${COLLECTIONS.auditoria}/logB`, {
    accion: 'veterinaria.editar',
    actorUid: 'adminB',
    orgId: 'orgB',
  });

  const notificaciones = new NotificacionesService(fb);
  const auditoria = new AuditoriaService(fb);
  const tenant = new TenantService(fb, notificaciones);
  const svc = new BackofficeService(fb, tenant, auditoria, notificaciones);
  return { svc, fs, auth };
}

describe('BackofficeService', () => {
  it('admin veterinaria ve solo su clinica y su equipo', async () => {
    const { svc } = build();

    await expect(svc.listarVeterinarias(adminVeterinaria)).resolves.toEqual([
      expect.objectContaining({ id: 'vetclin_1' }),
    ]);
    await expect(svc.listarMiembros(adminVeterinaria)).resolves.toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: 'm_admin_vet' }),
        expect.objectContaining({ id: 'm_vet1' }),
      ]),
    );
    const miembros = await svc.listarMiembros(adminVeterinaria);
    expect(miembros.map((m) => m.id)).not.toContain('m_vet2');
  });

  it('admin entidad ve solo su cadena', async () => {
    const { svc } = build();

    await expect(svc.listarVeterinarias(adminEntidad)).resolves.toEqual([
      expect.objectContaining({ id: 'vetclin_1' }),
    ]);
    const miembros = await svc.listarMiembros(adminEntidad);
    expect(miembros.map((m) => m.id).sort()).toEqual(['m_admin_ent', 'm_admin_vet', 'm_vet1']);
    expect(await svc.listarConsumos(adminEntidad)).toEqual([
      expect.objectContaining({ id: 'vet1_2026-06', porcentaje: 80 }),
    ]);
  });

  it('superadmin ve alcance global', async () => {
    const { svc } = build();

    expect(await svc.listarEntidades(superadmin)).toHaveLength(2);
    expect(await svc.listarVeterinarias(superadmin)).toHaveLength(2);
    expect(await svc.listarVeterinarios(superadmin)).toHaveLength(2);
    expect(await svc.listarConsumos(superadmin)).toHaveLength(2);
    expect(await svc.listarAuditoria(superadmin)).toHaveLength(2);
    await expect(svc.listarAuditoria(adminEntidad)).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('veterinario no accede a backoffice admin', async () => {
    const { svc } = build();

    await expect(svc.listarMiembros(veterinario)).rejects.toBeInstanceOf(ForbiddenException);
    await expect(svc.listarConsumos(veterinario)).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('bloquea cross-tenant y audita cambios de miembros permitidos', async () => {
    const { svc, fs, auth } = build();

    await expect(svc.setBloqueoMiembro(adminVeterinaria, 'm_vet2', true)).rejects.toBeInstanceOf(
      ForbiddenException,
    );

    await expect(svc.setBloqueoMiembro(adminVeterinaria, 'm_vet1', true)).resolves.toMatchObject({
      uid: 'vet1',
      bloqueado: true,
    });
    expect(auth.updateUser).toHaveBeenCalledWith('vet1', { disabled: true });
    expect(fs.store.get(`${COLLECTIONS.miembros}/m_vet1`)).toMatchObject({
      estado: 'bloqueado',
      bloqueado: true,
    });
    expect([...fs.store.values()].some((v) => v.accion === 'miembro.desactivar')).toBe(true);
    expect([...fs.store.values()].some((v) => v.tipo === 'miembro_desactivado' && v.destinatarioUid === 'vet1')).toBe(
      true,
    );
  });

  it('admin entidad edita datos basicos y deja auditoria', async () => {
    const { svc, fs } = build();

    await svc.actualizarEntidadActual(adminEntidad, { nombre: 'Entidad Norte Editada' });

    expect(fs.store.get(`${COLLECTIONS.entidades}/ent_1`)).toMatchObject({
      nombre: 'Entidad Norte Editada',
    });
    expect([...fs.store.values()].some((v) => v.accion === 'organizacion.editar')).toBe(true);
  });
});
