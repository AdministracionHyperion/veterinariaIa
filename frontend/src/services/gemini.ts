import axios from 'axios';
import type { ResultadoSOAP, MedicamentoSugerido, SignosVitales } from '../types';

const GEMINI_URL =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

const PROMPT_BASE = (transcription: string) => `Eres un asistente clínico veterinario experto. Analiza la transcripción de una consulta veterinaria y extrae toda la información disponible.

INSTRUCCIONES:
- Usa ÚNICAMENTE la información presente en la transcripción
- No inventes datos que no se mencionaron
- Si un dato no se menciona, usa null
- Usa terminología veterinaria clínica apropiada
- En el Plan incluye medicamentos con nombre, dosis, vía, frecuencia y duración

Devuelve ÚNICAMENTE un objeto JSON válido sin comentarios ni backticks:
{
  "motivo": "motivo principal de la consulta en una línea",
  "prioridad": "urgente|rutina|seguimiento|brigada",
  "signosVitales": {
    "peso": null,
    "temperatura": null,
    "frecuenciaCardiaca": null,
    "frecuenciaRespiratoria": null,
    "condicionCorporal": null
  },
  "subjetivo": "síntomas y anamnesis reportados",
  "objetivo": "hallazgos del examen físico",
  "analisis": "diagnóstico presuntivo o diferencial",
  "plan": "tratamiento completo con medicamentos y dosis",
  "medicamentosSugeridos": [
    {
      "nombre": "",
      "dosis": "",
      "via": "",
      "frecuencia": "",
      "duracion": "",
      "indicacion": ""
    }
  ]
}

Transcripción:
"${transcription}"
`;

const PROMPT_SIMPLE = (transcription: string) =>
  `Extrae esta transcripción en un objeto JSON con este formato estricto sin texto adicional: {"motivo":"","prioridad":"rutina","signosVitales":{},"subjetivo":"","objetivo":"","analisis":"","plan":"","medicamentosSugeridos":[]}. Transcripción: "${transcription}"`;

/**
 * Parsea el texto crudo que devuelve Gemini intentando, en orden:
 *   1) extraer el primer bloque {...} con regex (aguanta texto/backticks alrededor)
 *   2) limpiar fences ```json ... ``` y parsear todo
 * Devuelve el objeto parseado o null si no se pudo. Es PURA a proposito para poder
 * testearla sin mockear axios.
 */
export const parseGeminiJSON = (textResponse: string): unknown | null => {
  if (!textResponse) return null;
  try {
    const match = textResponse.match(/\{[\s\S]*\}/);
    if (match) return JSON.parse(match[0]);
  } catch {
    // seguimos con el limpiado de fences
  }
  try {
    const cleaned = textResponse
      .replace(/^```json\s*/i, '')
      .replace(/```\s*$/, '')
      .trim();
    return JSON.parse(cleaned);
  } catch {
    return null;
  }
};

const asString = (v: unknown): string => (typeof v === 'string' ? v : '');

const PRIORIDADES = ['urgente', 'rutina', 'seguimiento', 'brigada'] as const;
const asPrioridad = (v: unknown): ResultadoSOAP['prioridad'] =>
  (PRIORIDADES as readonly string[]).includes(v as string)
    ? (v as ResultadoSOAP['prioridad'])
    : 'rutina';

const asNumberOrUndef = (v: unknown): number | undefined =>
  typeof v === 'number' && !Number.isNaN(v) ? v : undefined;

const normalizeSignos = (raw: unknown): SignosVitales => {
  const s = (raw ?? {}) as Record<string, unknown>;
  const out: SignosVitales = {};
  const peso = asNumberOrUndef(s.peso);
  const talla = asNumberOrUndef(s.talla ?? s.altura);
  const temperatura = asNumberOrUndef(s.temperatura);
  const fc = asNumberOrUndef(s.frecuenciaCardiaca);
  const fr = asNumberOrUndef(s.frecuenciaRespiratoria);
  const cc = asNumberOrUndef(s.condicionCorporal);
  if (peso !== undefined) out.peso = peso;
  if (talla !== undefined) out.talla = talla;
  if (temperatura !== undefined) out.temperatura = temperatura;
  if (fc !== undefined) out.frecuenciaCardiaca = fc;
  if (fr !== undefined) out.frecuenciaRespiratoria = fr;
  if (cc !== undefined) out.condicionCorporal = cc as SignosVitales['condicionCorporal'];
  return out;
};

const normalizeMeds = (raw: unknown): MedicamentoSugerido[] => {
  if (!Array.isArray(raw)) return [];
  return raw.map((m) => {
    const med = (m ?? {}) as Record<string, unknown>;
    return {
      nombre: asString(med.nombre),
      dosis: asString(med.dosis),
      via: asString(med.via),
      frecuencia: asString(med.frecuencia),
      duracion: asString(med.duracion),
      indicacion: asString(med.indicacion),
    };
  });
};

/**
 * Normaliza el objeto crudo (parseado de Gemini) al tipo ResultadoSOAP.
 * Pura y testeable. `generadoPorIA` indica si esto salio de la IA o del fallback.
 */
export const normalizeResultadoSOAP = (raw: unknown, generadoPorIA: boolean): ResultadoSOAP => {
  const r = (raw ?? {}) as Record<string, unknown>;
  return {
    motivo: asString(r.motivo),
    prioridad: asPrioridad(r.prioridad),
    signosVitales: normalizeSignos(r.signosVitales),
    subjetivo: asString(r.subjetivo),
    objetivo: asString(r.objetivo),
    analisis: asString(r.analisis),
    plan: asString(r.plan),
    medicamentosSugeridos: normalizeMeds(r.medicamentosSugeridos),
    generadoPorIA,
  };
};

/**
 * Construye el ResultadoSOAP de fallback cuando la IA falla por completo: metemos
 * la transcripcion cruda en subjetivo y marcamos generadoPorIA:false para que la
 * UI lo muestre como "no estructurado" y nadie lo confunda con una nota real.
 */
export const buildFallbackResultado = (transcription: string): ResultadoSOAP => ({
  motivo: 'Consulta registrada (no estructurada)',
  prioridad: 'rutina',
  signosVitales: {},
  subjetivo: transcription,
  objetivo: '',
  analisis: '',
  plan: '',
  medicamentosSugeridos: [],
  generadoPorIA: false,
});

const callGemini = async (prompt: string, apiKey: string): Promise<string> => {
  const response = await axios.post(
    `${GEMINI_URL}?key=${apiKey}`,
    {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: 'application/json' },
    },
    { headers: { 'Content-Type': 'application/json' } }
  );
  const candidates = response.data?.candidates;
  if (!candidates || candidates.length === 0) {
    throw new Error('No se recibió respuesta de Gemini.');
  }
  return candidates[0].content?.parts?.[0]?.text || '';
};

/**
 * Genera la estructura SOAP a partir de la transcripcion usando Gemini.
 * Mantiene el comportamiento legacy: 1 intento + 1 reintento con prompt simple +
 * fallback silencioso si todo falla (pero ahora el fallback queda MARCADO).
 */
export const generateSOAP = async (transcription: string): Promise<ResultadoSOAP> => {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('Gemini API Key no configurada en las variables de entorno.');
  }

  try {
    const textResponse = await callGemini(PROMPT_BASE(transcription), apiKey);
    const parsed = parseGeminiJSON(textResponse);
    if (parsed) return normalizeResultadoSOAP(parsed, true);

    // No se pudo parsear -> reintento con prompt simplificado
    const retryText = await callGemini(PROMPT_SIMPLE(transcription), apiKey);
    const retryParsed = parseGeminiJSON(retryText);
    if (retryParsed) return normalizeResultadoSOAP(retryParsed, true);

    // Ni el reintento parseo: fallback marcado
    return buildFallbackResultado(transcription);
  } catch (error) {
    console.error('Error in Gemini service:', error);
    return buildFallbackResultado(transcription);
  }
};
