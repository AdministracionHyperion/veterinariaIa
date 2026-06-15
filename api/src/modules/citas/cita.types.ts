// Modelo de cita (agenda) + maquina de estados. Estados del PDF §3.4:
// Programada -> Realizada / Cancelada / No asistio. Los estados finales no transicionan.
export type EstadoCita = 'programada' | 'realizada' | 'cancelada' | 'no_asistio';

export const ESTADOS_CITA: EstadoCita[] = ['programada', 'realizada', 'cancelada', 'no_asistio'];

// Desde 'programada' se puede pasar a cualquier estado final. Los finales son terminales.
const TRANSICIONES: Record<EstadoCita, EstadoCita[]> = {
  programada: ['realizada', 'cancelada', 'no_asistio'],
  realizada: [],
  cancelada: [],
  no_asistio: [],
};

export function puedeTransicionar(desde: EstadoCita, hacia: EstadoCita): boolean {
  return TRANSICIONES[desde]?.includes(hacia) ?? false;
}

export function transicionesValidas(desde: EstadoCita): EstadoCita[] {
  return TRANSICIONES[desde] ?? [];
}

export interface CitaDoc {
  id: string;
  orgId?: string;
  veterinarioId?: string;
  pacienteId?: string;
  titulo: string;
  // ISO datetime de la cita.
  fecha: string;
  estado: EstadoCita;
  notas?: string;
  creadoEn?: unknown;
}
