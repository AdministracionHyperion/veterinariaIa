export type Phase2CapabilityStatus =
  | 'safe_available'
  | 'contract_ready'
  | 'provider_required'
  | 'deferred_external';

export interface Phase2Capability {
  id: string;
  label: string;
  status: Phase2CapabilityStatus;
  enabled: boolean;
  summary: string;
  guard: string;
}

export const PHASE2_CAPABILITIES: readonly Phase2Capability[] = [
  {
    id: 'whatsapp_sms_automatico',
    label: 'WhatsApp/SMS automatico',
    status: 'provider_required',
    enabled: false,
    summary: 'La plataforma mantiene WhatsApp link seguro; no envia mensajes automaticos sin proveedor y opt-in.',
    guard: 'Sin credenciales, opt-in, rate limit y aprobacion operativa no se activa envio real.',
  },
  {
    id: 'recordatorios_propietario',
    label: 'Recordatorios a propietario',
    status: 'contract_ready',
    enabled: false,
    summary: 'Jobs internos ya generan recordatorios clinicos; salida a propietario queda detras de canal externo.',
    guard: 'No contacta propietarios hasta tener consentimiento y canal server-side configurado.',
  },
  {
    id: 'mrr_dunning_dian',
    label: 'MRR, dunning y DIAN',
    status: 'deferred_external',
    enabled: false,
    summary: 'Cartera y recibos no fiscales existen; dunning automatico y factura DIAN no se activan desde UI.',
    guard: 'DIAN requiere integracion fiscal certificada y dunning requiere politica comercial aprobada.',
  },
  {
    id: 'ia_longitudinal',
    label: 'Resumen longitudinal IA',
    status: 'contract_ready',
    enabled: false,
    summary: 'Evolucion clinica basica existe con datos reales; resumen IA queda como salida server-side futura.',
    guard: 'No inventa datos faltantes ni llama modelos IA sin contrato backend y evaluacion clinica.',
  },
  {
    id: 'instrucciones_alta_ia',
    label: 'Instrucciones de alta IA',
    status: 'contract_ready',
    enabled: false,
    summary: 'SOAP y PDF soportan recomendaciones clinicas; instrucciones IA de alta requieren revision veterinaria.',
    guard: 'Debe quedar en borrador revisable y nunca enviarse automaticamente.',
  },
  {
    id: 'mapas_analitica_avanzada',
    label: 'Mapas y analitica avanzada',
    status: 'deferred_external',
    enabled: false,
    summary: 'Metricas y brigadas cubren operacion basica; mapas requieren geocodificacion y privacidad territorial.',
    guard: 'No envia direcciones a proveedores de mapas sin consentimiento y configuracion server-side.',
  },
];
