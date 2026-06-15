// Tipos de dominio de consulta. No es el tipo completo del frontend; solo lo que el
// backend necesita leer/escribir. Mantenemos veterinarioId por compatibilidad y
// agregamos orgId (multi-tenant).
export interface ConsultaDoc {
  id: string;
  numeroHC?: string;
  pacienteId?: string;
  veterinarioId?: string;
  orgId?: string;
  estado?: 'procesando' | 'borrador' | 'aprobada' | 'error';
  audioUrl?: string;
  audioPath?: string;
  transcripcion?: string;
  fechaHora?: unknown;
  creadoEn?: unknown;
}
