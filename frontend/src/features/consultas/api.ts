import { apiClient } from '../../lib/apiClient';
import { toAppError } from '../../lib/errors';
import { normalizeResultadoSOAP } from './soapNormalize';
import type { ResultadoSOAP } from '../../types';

// Capa de API de consultas. IA, documentos y correo pasan siempre por /v1 con
// credenciales server-side; el navegador no llama Cloud Functions legacy.

const blobToBase64 = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') resolve(reader.result.split(',')[1]);
      else reject(new Error('Error al convertir blob a base64'));
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

export const transcribirAudio = async (audioBlob: Blob, audioPath?: string): Promise<string> => {
  try {
    const body = audioPath
      ? { audioPath, mimeType: audioBlob.type || 'audio/webm' }
      : { audioBase64: await blobToBase64(audioBlob), mimeType: audioBlob.type || 'audio/webm' };
    const res = await apiClient.post<{ transcripcion: string }>('/v1/ia/transcribir', body);
    return res.data?.transcripcion ?? '';
  } catch (err) {
    throw toAppError(err, 'ia/transcribir', 'Error al transcribir el audio.');
  }
};

export const generarSOAP = async (transcripcion: string): Promise<ResultadoSOAP> => {
  try {
    const res = await apiClient.post<unknown>('/v1/ia/soap', { transcripcion });
    return normalizeResultadoSOAP(res.data, true);
  } catch (err) {
    throw toAppError(err, 'ia/soap', 'Error al generar la nota SOAP.');
  }
};

export const obtenerUrlPDF = async (
  consultaId: string,
  generarBlobLocal?: () => Blob,
): Promise<string> => {
  void generarBlobLocal;
  try {
    const res = await apiClient.post<{ url: string }>(`/v1/consultas/${consultaId}/pdf`);
    return res.data.url;
  } catch (err) {
    throw toAppError(err, 'docs/pdf', 'Error al generar el PDF.');
  }
};

export const obtenerUrlWhatsAppHistorial = async (consultaId: string): Promise<string> => {
  try {
    const res = await apiClient.post<{ url: string }>(`/v1/consultas/${consultaId}/whatsapp`);
    return res.data.url;
  } catch (err) {
    throw toAppError(err, 'docs/whatsapp', 'Error al generar el enlace de WhatsApp.');
  }
};

export interface EmailHistorialPayload {
  emailDestinatario: string;
  nombrePropietario: string;
  nombrePaciente: string;
  nombreVet: string;
  pdfUrl?: string;
}

export const enviarHistorialEmail = async (
  consultaId: string,
  payload: EmailHistorialPayload,
): Promise<boolean> => {
  const apiPayload = { ...payload };
  delete apiPayload.pdfUrl;
  try {
    const res = await apiClient.post<{ success: boolean }>(
      `/v1/consultas/${consultaId}/email`,
      apiPayload,
    );
    return res.data?.success ?? false;
  } catch (err) {
    throw toAppError(err, 'docs/email', 'Error al enviar el correo.');
  }
};

export interface CrearEnmiendaInput {
  motivoEnmienda: string;
  subjetivo?: string;
  objetivo?: string;
  analisis?: string;
  plan?: string;
}

export const crearEnmiendaConsulta = async (
  consultaId: string,
  input: CrearEnmiendaInput,
): Promise<{ enmiendaId: string }> => {
  try {
    const res = await apiClient.post<{ enmiendaId: string }>(
      `/v1/consultas/${consultaId}/enmienda`,
      input,
    );
    return { enmiendaId: res.data.enmiendaId };
  } catch (err) {
    throw toAppError(err, 'consultas/enmienda', 'Error al crear la enmienda.');
  }
};
