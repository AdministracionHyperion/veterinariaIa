import { getFunctions, httpsCallable } from 'firebase/functions';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from '../../lib/firebase';
import { apiClient } from '../../lib/apiClient';
import { getFeatureFlags } from '../../lib/featureFlags';
import { toAppError } from '../../lib/errors';
import { transcribeAudio } from '../../services/whisper';
import { generateSOAP, normalizeResultadoSOAP } from '../../services/gemini';
import type { ResultadoSOAP } from '../../types';

// Capa de API de consultas. Cada funcion mira el feature flag correspondiente y
// decide: camino LEGACY (Firestore/Gemini/Cloud Functions directo desde el navegador)
// o camino API NUEVO (apiClient). Con los flags apagados -> 100% legacy, identico.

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

// ─── NUMERO DE HISTORIA CLINICA ────────────────────────────
/**
 * Genera el numero de HC. Legacy: Cloud Function callable 'generarNumeroHC' (sin id).
 * API: POST /v1/consultas/:id/hc -> {numeroHC}. Devuelve '' si no se pudo (igual que
 * el codigo viejo, que dejaba la consulta sin numero antes que romper).
 */
export const generarNumeroHC = async (consultaId: string): Promise<string> => {
  const { useApiHC } = getFeatureFlags();
  try {
    if (useApiHC) {
      const res = await apiClient.post<{ numeroHC: string }>(`/v1/consultas/${consultaId}/hc`);
      return res.data?.numeroHC ?? '';
    }
    const functions = getFunctions();
    const generarHC = httpsCallable<unknown, { numeroHC: string }>(functions, 'generarNumeroHC');
    const resultado = await generarHC({});
    return resultado.data?.numeroHC ?? '';
  } catch (err) {
    console.error('Error al generar número HC:', err);
    return '';
  }
};

// ─── TRANSCRIPCION ─────────────────────────────────────────
/**
 * Transcribe el audio. Legacy: Gemini directo desde el navegador (whisper.ts).
 * API: POST /v1/ia/transcribir {audioBase64, mimeType} -> {transcripcion}.
 */
export const transcribirAudio = async (audioBlob: Blob): Promise<string> => {
  const { useApiIA } = getFeatureFlags();
  if (!useApiIA) return transcribeAudio(audioBlob);

  try {
    const audioBase64 = await blobToBase64(audioBlob);
    const res = await apiClient.post<{ transcripcion: string }>('/v1/ia/transcribir', {
      audioBase64,
      mimeType: audioBlob.type || 'audio/webm',
    });
    return res.data?.transcripcion ?? '';
  } catch (err) {
    throw toAppError(err, 'ia/transcribir', 'Error al transcribir el audio.');
  }
};

// ─── GENERACION SOAP ───────────────────────────────────────
/**
 * Estructura la transcripcion en SOAP. Legacy: Gemini directo (gemini.ts).
 * API: POST /v1/ia/soap {transcripcion} -> objeto SOAP. Cuando viene de la API
 * asumimos que esta estructurado de verdad (generadoPorIA:true).
 */
export const generarSOAP = async (transcripcion: string): Promise<ResultadoSOAP> => {
  const { useApiIA } = getFeatureFlags();
  if (!useApiIA) return generateSOAP(transcripcion);

  try {
    const res = await apiClient.post<unknown>('/v1/ia/soap', { transcripcion });
    return normalizeResultadoSOAP(res.data, true);
  } catch (err) {
    throw toAppError(err, 'ia/soap', 'Error al generar la nota SOAP.');
  }
};

// ─── DOCUMENTOS: PDF ───────────────────────────────────────
/**
 * Sube un PDF ya generado en el cliente a Storage y devuelve la URL (camino legacy).
 * Si el flag de docs esta ON, en cambio le pedimos a la API que genere+devuelva la
 * URL del PDF server-side (no usa el blob local).
 */
export const obtenerUrlPDF = async (
  consultaId: string,
  generarBlobLocal: () => Blob
): Promise<string> => {
  const { useApiDocs } = getFeatureFlags();
  if (useApiDocs) {
    try {
      const res = await apiClient.post<{ url: string }>(`/v1/consultas/${consultaId}/pdf`);
      return res.data.url;
    } catch (err) {
      throw toAppError(err, 'docs/pdf', 'Error al generar el PDF.');
    }
  }

  const blob = generarBlobLocal();
  const pdfRef = ref(storage, `historiales/${consultaId}.pdf`);
  await uploadBytes(pdfRef, blob);
  return getDownloadURL(pdfRef);
};

// ─── DOCUMENTOS: EMAIL ─────────────────────────────────────
export interface EmailHistorialPayload {
  emailDestinatario: string;
  nombrePropietario: string;
  nombrePaciente: string;
  pdfUrl: string;
  nombreVet: string;
}

/**
 * Envia el historial por email. Legacy: Cloud Function callable 'enviarHistorialEmail'.
 * API: POST /v1/consultas/:id/email -> {success}.
 */
export const enviarHistorialEmail = async (
  consultaId: string,
  payload: EmailHistorialPayload
): Promise<boolean> => {
  const { useApiDocs } = getFeatureFlags();
  try {
    if (useApiDocs) {
      const res = await apiClient.post<{ success: boolean }>(
        `/v1/consultas/${consultaId}/email`,
        payload
      );
      return res.data?.success ?? false;
    }
    const functions = getFunctions();
    const enviarEmail = httpsCallable<EmailHistorialPayload, { success?: boolean }>(
      functions,
      'enviarHistorialEmail'
    );
    await enviarEmail(payload);
    return true;
  } catch (err) {
    throw toAppError(err, 'docs/email', 'Error al enviar el correo.');
  }
};
