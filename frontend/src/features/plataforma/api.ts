import { apiClient } from '../../lib/apiClient';

export interface SystemConfigDefaults {
  suscripcionDiasPorVencer: number;
  suscripcionDiasGracia: number;
  consumoAlertaPorcentaje: number;
  sesionInactivaHoras: number;
  citaProximaHoras: number;
  citaDiaAnteriorHoras: number;
  vacunasVentanaProximaDias: number;
  invitacionTtlHoras: number;
}

export interface SystemOperationalConfig {
  schedulerAutoRunEnabled: boolean;
}

export type ActualizarSystemConfigInput = Partial<SystemConfigDefaults & SystemOperationalConfig>;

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

export interface SystemConfigPublicView {
  defaults: SystemConfigDefaults;
  operational: SystemOperationalConfig;
  integrations: {
    email: {
      mode: 'mock' | 'provider_configured' | 'disabled';
      realProviderConfigured: boolean;
      mockAllowed: boolean;
    };
    whatsapp: {
      mode: 'safe_link_only';
      realApiEnabled: false;
    };
    wompi: {
      mode: 'server_side_tenant_config';
      checkoutGlobalEnabled: false;
      globalSecretsPresent: boolean;
      baseUrl: string;
    };
    jobs: {
      queueDriver: string;
      schedulerAutoRunEnabled: boolean;
      workerGuard: 'x-worker-secret';
      workerUrlConfigured: boolean;
      lastRun?: {
        ranAt?: string;
        ok?: boolean;
        durationMs?: number;
        created?: number;
        skipped?: number;
        updated?: number;
        errors?: number;
        events?: number;
      };
    };
  };
  phase2: readonly Phase2Capability[];
  notes: string[];
}

export const obtenerConfiguracionPlataforma = async (): Promise<SystemConfigPublicView> => {
  const res = await apiClient.get<SystemConfigPublicView>('/v1/sistema/configuracion');
  return res.data;
};

export const actualizarConfiguracionPlataforma = async (
  input: ActualizarSystemConfigInput,
): Promise<SystemConfigPublicView> => {
  const res = await apiClient.patch<SystemConfigPublicView>('/v1/sistema/configuracion', input);
  return res.data;
};
