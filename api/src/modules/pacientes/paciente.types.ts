// Modelo de paciente (mascota + propietario). Campos del PDF §3.4.
export type Sexo = 'macho' | 'hembra' | 'desconocido';
export type EstadoReproductivo = 'entero' | 'castrado' | 'desconocido';

export interface Propietario {
  nombre?: string;
  telefono?: string;
  email?: string;
  whatsapp?: string;
  codigoPais?: string;
}

export interface PacienteDoc {
  id: string;
  // id legible tipo PAC-000256 (por entidad).
  codigo?: string;
  orgId?: string;
  veterinarioId?: string;
  nombre: string;
  especie?: string;
  raza?: string;
  fechaNacimiento?: string;
  edad?: string;
  sexo?: Sexo;
  estadoReproductivo?: EstadoReproductivo;
  color?: string;
  chip?: string;
  /** URL de Firebase Storage (fotos-pacientes/{orgId}/{pacienteId}/...). */
  foto?: string;
  propietario?: Propietario;
  notas?: string;
  ultimoPeso?: number;
  ultimaTalla?: number;
  // soft delete: si esta seteado, el paciente esta "eliminado" pero persiste en BD.
  deletedAt?: string | null;
  creadoEn?: unknown;
}

export type PacienteCreate = Omit<PacienteDoc, 'id' | 'codigo' | 'creadoEn' | 'deletedAt'>;
export type PacienteUpdate = Partial<Omit<PacienteDoc, 'id' | 'orgId' | 'veterinarioId' | 'codigo'>>;
