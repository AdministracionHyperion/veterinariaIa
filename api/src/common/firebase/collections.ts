// Nombres de colecciones en un solo lugar para no andar con strings sueltos.
export const COLLECTIONS = {
  organizaciones: 'organizaciones',
  miembros: 'miembros',
  veterinarios: 'veterinarios',
  pacientes: 'pacientes',
  consultas: 'consultas',
  citas: 'citas',
  brigadas: 'brigadas',
  configuracion: 'configuracion',
} as const;

// Doc del contador global legacy (el que revienta con carga). Lo mantenemos para compat.
export const CONTADOR_HC_LEGACY = 'contadorHC';

// Prefijo del contador por clinica (uno por org -> sin contencion entre clinicas).
export const contadorHcDocId = (orgId: string): string => `contadorHC_${orgId}`;
