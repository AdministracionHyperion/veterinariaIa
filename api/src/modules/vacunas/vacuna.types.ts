// Modelo de vacuna + calculo de estado por fecha. Estados del PDF §3.4:
// Al dia / Proxima a vencer / Vencida. La "ventana" de proximidad es configurable.
export type EstadoVacuna = 'al_dia' | 'proxima' | 'vencida';

export const VENTANA_PROXIMA_DIAS = 30;

const MS_DIA = 24 * 60 * 60 * 1000;

// Calcula el estado segun la proxima dosis respecto a hoy.
//  - sin proxima dosis -> al_dia (no hay vencimiento programado).
//  - proxima < hoy        -> vencida.
//  - hoy <= proxima <= hoy+ventana -> proxima (a vencer pronto).
//  - proxima > hoy+ventana -> al_dia.
export function calcularEstadoVacuna(
  proximaDosis: string | undefined | null,
  hoy: Date = new Date(),
  ventanaDias: number = VENTANA_PROXIMA_DIAS,
): EstadoVacuna {
  if (!proximaDosis) return 'al_dia';
  const prox = new Date(proximaDosis);
  if (Number.isNaN(prox.getTime())) return 'al_dia';
  const diffDias = Math.floor((prox.getTime() - hoy.getTime()) / MS_DIA);
  if (diffDias < 0) return 'vencida';
  if (diffDias <= ventanaDias) return 'proxima';
  return 'al_dia';
}

export interface VacunaDoc {
  id: string;
  orgId?: string;
  veterinarioId?: string;
  pacienteId: string;
  nombre: string;
  aplicada?: string;
  proximaDosis?: string;
  notas?: string;
  // calculado al leer (no se persiste).
  estado?: EstadoVacuna;
  creadoEn?: unknown;
}
