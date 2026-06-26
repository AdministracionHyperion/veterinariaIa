import {
  CATALOGO_VACUNAS_BASE,
  type VacunaCatalogoBase,
} from '../vacunas/catalogo-vacunas';

export interface SystemConfig {
  suscripcionDiasPorVencer: number;
  suscripcionDiasGracia: number;
  consumoAlertaPorcentaje: number;
  sesionInactivaHoras: number;
  duracionMaximaAudioMinutos: number;
  citaProximaHoras: number;
  citaDiaAnteriorHoras: number;
  vacunasVentanaProximaDias: number;
  invitacionTtlHoras: number;
}

export interface SystemCatalogConfig {
  catalogoVacunasBase: VacunaCatalogoBase[];
}

export interface SystemOperationalConfig {
  schedulerAutoRunEnabled: boolean;
}

export const SYSTEM_CONFIG_DOC_ID = 'plataforma';

// Defaults operativos. Super Admin puede sobrescribirlos desde configuracion/plataforma.
export const SYSTEM_CONFIG: SystemConfig = {
  suscripcionDiasPorVencer: 5,
  suscripcionDiasGracia: 5,
  consumoAlertaPorcentaje: 80,
  sesionInactivaHoras: 8,
  duracionMaximaAudioMinutos: 10,
  citaProximaHoras: 2,
  citaDiaAnteriorHoras: 24,
  vacunasVentanaProximaDias: 30,
  invitacionTtlHoras: 48,
};

export const SYSTEM_CATALOG_CONFIG: SystemCatalogConfig = {
  catalogoVacunasBase: CATALOGO_VACUNAS_BASE,
};

export const SYSTEM_OPERATIONAL_CONFIG: SystemOperationalConfig = {
  schedulerAutoRunEnabled: false,
};

export const SYSTEM_CONFIG_KEYS = Object.keys(SYSTEM_CONFIG) as Array<keyof SystemConfig>;
