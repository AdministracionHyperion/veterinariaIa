import { describe, it, expect } from 'vitest';
import {
  MENSAJE_SIN_PERMISO_APROBAR,
  MENSAJE_SIN_PERMISO_ELIMINAR,
  ROLES_CANONICOS,
  modulosInicioPorRol,
  navItemsForRole,
  nivelAcceso,
  normalizarRol,
  puedeAprobar,
  puedeEliminar,
  puedeVerModulo,
  rolLabel,
} from './rbac';

describe('rbac (matriz de modulos por rol)', () => {
  it('R121: roles canonicos humanos coinciden con el PDF', () => {
    expect(ROLES_CANONICOS).toEqual([
      'superadmin',
      'admin_entidad',
      'admin_veterinaria',
      'veterinario',
    ]);
    expect(ROLES_CANONICOS).not.toContain('asistente');
    expect(ROLES_CANONICOS).not.toContain('sistema');
    expect(normalizarRol('sistema' as never)).toBeNull();
  });

  it('vet NO ve entidades/veterinarios/planes/configuracion (restringido)', () => {
    expect(puedeVerModulo('entidades', 'vet')).toBe(false);
    expect(puedeVerModulo('veterinarios', 'vet')).toBe(false);
    expect(puedeVerModulo('planes', 'vet')).toBe(false);
    expect(puedeVerModulo('configuracion', 'vet')).toBe(false);
  });

  it('vet SI ve pacientes/consultaIA/pdf/agenda/vacunas/metricas/notificaciones', () => {
    for (const m of ['pacientes', 'consultaIA', 'pdf', 'agenda', 'vacunas', 'metricas', 'notificaciones'] as const) {
      expect(puedeVerModulo(m, 'vet')).toBe(true);
    }
  });

  it('admin legacy ve veterinarios y planes y entidades', () => {
    expect(puedeVerModulo('veterinarios', 'admin')).toBe(true);
    expect(puedeVerModulo('planes', 'admin')).toBe(true);
    expect(puedeVerModulo('entidades', 'admin')).toBe(true);
  });

  it('superadmin ve soporte, auditoria y configuracion', () => {
    expect(puedeVerModulo('soporte', 'superadmin')).toBe(true);
    expect(puedeVerModulo('auditoria', 'superadmin')).toBe(true);
    expect(puedeVerModulo('configuracion', 'superadmin')).toBe(true);
  });

  it('sin rol no ve nada', () => {
    expect(puedeVerModulo('pacientes', null)).toBe(false);
  });

  it('niveles correctos para auditoria', () => {
    expect(nivelAcceso('auditoria', 'superadmin')).toBe('total');
    expect(nivelAcceso('auditoria', 'admin')).toBe('parcial');
    expect(nivelAcceso('auditoria', 'vet')).toBe('limitado');
  });

  it('rolLabel legible y compatible con legacy', () => {
    expect(rolLabel('superadmin')).toBe('Super Admin');
    expect(rolLabel('admin')).toBe('Admin Entidad');
    expect(rolLabel('admin_entidad')).toBe('Admin Entidad');
    expect(rolLabel('admin_veterinaria')).toBe('Admin Veterinaria');
    expect(rolLabel('vet')).toBe('Veterinario');
    expect(rolLabel('veterinario')).toBe('Veterinario');
    expect(rolLabel('asistente')).toBe('Rol legacy');
    expect(rolLabel(null)).toBe('Invitado');
  });

  it('normaliza roles legacy hacia roles V2 visibles', () => {
    expect(normalizarRol('admin')).toBe('admin_entidad');
    expect(normalizarRol('vet')).toBe('veterinario');
    expect(normalizarRol('admin_veterinaria')).toBe('admin_veterinaria');
    expect(normalizarRol('asistente')).toBeNull();
  });

  it('admin_entidad y admin_veterinaria tienen modulos separados', () => {
    expect(puedeVerModulo('entidades', 'admin_entidad')).toBe(true);
    expect(puedeVerModulo('entidades', 'admin_veterinaria')).toBe(false);
    expect(puedeVerModulo('veterinarias', 'admin_entidad')).toBe(true);
    expect(puedeVerModulo('veterinarias', 'admin_veterinaria')).toBe(true);
  });

  it('R123: asistente legacy no ve modulos V2', () => {
    expect(puedeVerModulo('entidades', 'asistente')).toBe(false);
    expect(puedeVerModulo('pacientes', 'asistente')).toBe(false);
    expect(navItemsForRole('asistente')).toEqual([]);
  });

  it('puedeEliminar: roles clinicos/admin si; asistente y sin rol no', () => {
    expect(puedeEliminar('admin')).toBe(true);
    expect(puedeEliminar('admin_entidad')).toBe(true);
    expect(puedeEliminar('admin_veterinaria')).toBe(true);
    expect(puedeEliminar('vet')).toBe(true);
    expect(puedeEliminar('superadmin')).toBe(true);
    expect(puedeEliminar('asistente')).toBe(false);
    expect(puedeEliminar(null)).toBe(false);
    expect(MENSAJE_SIN_PERMISO_ELIMINAR).toBe('Tu rol no permite eliminar registros.');
  });

  it('puedeAprobar: admin legacy/vet/admin veterinaria/superadmin si; asistente/admin entidad no', () => {
    expect(puedeAprobar('admin')).toBe(true);
    expect(puedeAprobar('vet')).toBe(true);
    expect(puedeAprobar('veterinario')).toBe(true);
    expect(puedeAprobar('admin_veterinaria')).toBe(true);
    expect(puedeAprobar('superadmin')).toBe(true);
    expect(puedeAprobar('admin_entidad')).toBe(false);
    expect(puedeAprobar('asistente')).toBe(false);
    expect(puedeAprobar(null)).toBe(false);
    expect(MENSAJE_SIN_PERMISO_APROBAR).toContain('aprobar historias');
  });

  it('navItemsForRole muestra soporte solo para superadmin', () => {
    const superadminItems = navItemsForRole('superadmin').map((i) => i.id);
    expect(superadminItems).toContain('soporte');
    expect(superadminItems).not.toContain('entidad');
    expect(navItemsForRole('admin_entidad').map((i) => i.id)).not.toContain('soporte');
  });

  it('modulosInicioPorRol separa dashboards por rol', () => {
    expect(modulosInicioPorRol('admin_entidad').map((i) => i.id)).toEqual(
      expect.arrayContaining(['entidad', 'veterinarias', 'suscripcion']),
    );
    expect(modulosInicioPorRol('admin_veterinaria').map((i) => i.id)).toEqual(
      expect.arrayContaining(['veterinarias', 'pacientes', 'nueva-consulta', 'suscripcion']),
    );
    expect(modulosInicioPorRol('asistente')).toEqual([]);
  });
});
