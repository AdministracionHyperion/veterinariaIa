import type { Notificacion } from './api';

export function rutaNotificacion(
  n: Pick<Notificacion, 'resourcePath' | 'resourceType' | 'resourceId' | 'pacienteId' | 'consultaId'>,
): string | null {
  const pacienteId = cleanId(n.pacienteId);
  const consultaId = cleanId(n.consultaId);
  if (pacienteId && consultaId) return `/pacientes/${pacienteId}/consultas/${consultaId}`;
  if (pacienteId && (n.resourceType === 'consulta' || n.resourceType === 'paciente')) return `/pacientes/${pacienteId}`;

  const raw = n.resourcePath?.trim();
  if (raw?.startsWith('/')) return raw;
  if (raw) {
    const [collection, id, nestedCollection, nestedId] = raw.split('/');
    if (collection === 'pacientes' && id && nestedCollection === 'consultas' && nestedId) {
      return `/pacientes/${id}/consultas/${nestedId}`;
    }
    if (collection === 'pacientes' && id) return `/pacientes/${id}`;
    if (collection === 'citas') return '/agenda';
    if (collection === 'vacunas') return '/vacunas';
    if (collection === 'consultas') return pacienteId ? `/pacientes/${pacienteId}` : '/pacientes';
    if (collection === 'consumos' || collection === 'suscripciones') return '/suscripcion';
    if (collection === 'solicitudesTecnicas') return '/entidad';
  }

  switch (n.resourceType) {
    case 'paciente':
      return n.resourceId ? `/pacientes/${n.resourceId}` : '/pacientes';
    case 'cita':
      return '/agenda';
    case 'vacuna':
      return '/vacunas';
    case 'consulta':
      return pacienteId ? `/pacientes/${pacienteId}` : '/pacientes';
    case 'consumo':
    case 'suscripcion':
      return '/suscripcion';
    case 'solicitud_tecnica':
      return '/entidad';
    default:
      return null;
  }
}

function cleanId(value: string | null | undefined): string | null {
  const clean = value?.trim();
  return clean ? clean : null;
}
