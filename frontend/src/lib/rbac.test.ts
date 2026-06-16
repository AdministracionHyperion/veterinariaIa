import { describe, it, expect } from 'vitest';
import { puedeVerModulo, nivelAcceso, rolLabel, puedeEliminar, puedeAprobar, MENSAJE_SIN_PERMISO_ELIMINAR, MENSAJE_SIN_PERMISO_APROBAR } from './rbac';

describe('rbac (matriz de modulos por rol)', () => {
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

  it('admin ve veterinarios y planes (Total) y entidades (Parcial)', () => {
    expect(puedeVerModulo('veterinarios', 'admin')).toBe(true);
    expect(puedeVerModulo('planes', 'admin')).toBe(true);
    expect(puedeVerModulo('entidades', 'admin')).toBe(true);
  });

  it('superadmin ve todo', () => {
    expect(puedeVerModulo('entidades', 'superadmin')).toBe(true);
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

  it('rolLabel legible', () => {
    expect(rolLabel('superadmin')).toBe('Super Admin');
    expect(rolLabel('admin')).toBe('Admin Entidad');
    expect(rolLabel('vet')).toBe('Veterinario');
    expect(rolLabel('asistente')).toBe('Asistente');
    expect(rolLabel(null)).toBe('Invitado');
  });

  it('asistente NO ve entidades', () => {
    expect(puedeVerModulo('entidades', 'asistente')).toBe(false);
  });

  it('puedeEliminar: admin/vet/superadmin sí; asistente y sin rol no', () => {
    expect(puedeEliminar('admin')).toBe(true);
    expect(puedeEliminar('vet')).toBe(true);
    expect(puedeEliminar('superadmin')).toBe(true);
    expect(puedeEliminar('asistente')).toBe(false);
    expect(puedeEliminar(null)).toBe(false);
    expect(MENSAJE_SIN_PERMISO_ELIMINAR).toBe('Tu rol no permite eliminar registros.');
  });

  it('puedeAprobar: admin/vet/superadmin sí; asistente y sin rol no', () => {
    expect(puedeAprobar('admin')).toBe(true);
    expect(puedeAprobar('vet')).toBe(true);
    expect(puedeAprobar('superadmin')).toBe(true);
    expect(puedeAprobar('asistente')).toBe(false);
    expect(puedeAprobar(null)).toBe(false);
    expect(MENSAJE_SIN_PERMISO_APROBAR).toContain('aprobar historias');
  });
});
