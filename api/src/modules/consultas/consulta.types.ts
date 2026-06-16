// Tipos de dominio de consulta. No es el tipo completo del frontend; solo lo que el
// backend necesita leer/escribir. Mantenemos veterinarioId por compatibilidad y
// agregamos orgId (multi-tenant).
export interface ConsultaSoap {
  subjetivo?: string;
  objetivo?: string;
  analisis?: string;
  plan?: string;
  medicamentosSugeridos?: unknown[];
  generadoPorIA?: boolean;
}

export interface ConsultaSignosVitales {
  peso?: number | null;
  talla?: number | null;
  temperatura?: number | null;
  frecuenciaCardiaca?: number | null;
  frecuenciaRespiratoria?: number | null;
  condicionCorporal?: number | null;
}

export interface ConsultaDoc {
  id: string;
  numeroHC?: string;
  pacienteId?: string;
  veterinarioId?: string;
  orgId?: string;
  /** Cita de agenda que originó esta consulta. */
  citaId?: string;
  estado?: 'procesando' | 'borrador' | 'aprobada' | 'error';
  audioUrl?: string;
  audioPath?: string;
  transcripcion?: string;
  motivo?: string;
  prioridad?: 'urgente' | 'rutina' | 'seguimiento' | 'brigada';
  signosVitales?: ConsultaSignosVitales;
  soap?: ConsultaSoap;
  fechaHora?: unknown;
  creadoEn?: unknown;
  actualizadoEn?: unknown;
}
