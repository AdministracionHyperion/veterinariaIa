export type EstadoBrigada = 'planificada' | 'en_curso' | 'finalizada';

export interface UbicacionBrigada {
  direccion: string;
  ciudad: string;
  lat?: number;
  lng?: number;
}

export interface BrigadaDoc {
  id: string;
  nombre: string;
  fecha: string;
  ubicacion: UbicacionBrigada;
  veterinarioIds: string[];
  orgId?: string;
  entidadId?: string;
  estado: EstadoBrigada;
  totalConsultas?: number;
  creadoEn?: string;
  actualizadoEn?: string;
}
