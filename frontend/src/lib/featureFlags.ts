// Lectura centralizada de feature flags. Los flujos funcionales deben ir por /v1;
// el fallback legacy solo puede activarse localmente de forma explicita.
//
// Centralizar esto evita el clasico "import.meta.env.VITE_USE_API_X === 'true'"
// repartido por medio repo, que es facil de tipear mal y dificil de mockear en tests.

const parseBool = (value: string | undefined): boolean => {
  if (!value) return false;
  const v = value.trim().toLowerCase();
  return v === 'true' || v === '1' || v === 'on' || v === 'yes';
};

const parseOptionalBool = (value: string | undefined): boolean | null => {
  if (value === undefined || value.trim() === '') return null;
  const v = value.trim().toLowerCase();
  if (v === 'true' || v === '1' || v === 'on' || v === 'yes') return true;
  if (v === 'false' || v === '0' || v === 'off' || v === 'no') return false;
  return null;
};

const isProductionMode = (): boolean =>
  import.meta.env.PROD === true || import.meta.env.MODE === 'production';

const legacyFirebaseFallbackAllowed = (): boolean =>
  !isProductionMode() && parseBool(import.meta.env.VITE_ALLOW_LEGACY_FIREBASE);

const functionalApiFlag = (value: string | undefined): boolean => {
  if (isProductionMode()) return true;
  const requested = parseOptionalBool(value);
  if (requested === false && legacyFirebaseFallbackAllowed()) return false;
  return true;
};

export interface FeatureFlags {
  /** Generar numero de HC via API en vez de la Cloud Function callable */
  useApiHC: boolean;
  /** Transcripcion + SOAP via API en vez de pegarle a Gemini desde el navegador */
  useApiIA: boolean;
  /** Generacion/envio de documentos (PDF, email) via API */
  useApiDocs: boolean;
  /** CRUD (pacientes, citas, vacunas) via API /v1 en vez de Firestore directo */
  useApiCRUD: boolean;
  /** Envio real de correo al propietario (apagado por defecto en demo) */
  emailRealEnabled: boolean;
}

export const getFeatureFlags = (): FeatureFlags => ({
  useApiHC: functionalApiFlag(import.meta.env.VITE_USE_API_HC),
  useApiIA: true,
  useApiDocs: functionalApiFlag(import.meta.env.VITE_USE_API_DOCS),
  useApiCRUD: functionalApiFlag(import.meta.env.VITE_USE_API_CRUD),
  emailRealEnabled: parseBool(import.meta.env.VITE_EMAIL_REAL_ENABLED),
});

// Helpers puntuales por si en algun lado solo interesa un flag.
export const useApiHC = (): boolean => getFeatureFlags().useApiHC;
export const useApiIA = (): boolean => getFeatureFlags().useApiIA;
export const useApiDocs = (): boolean => getFeatureFlags().useApiDocs;
export const useApiCRUD = (): boolean => getFeatureFlags().useApiCRUD;
