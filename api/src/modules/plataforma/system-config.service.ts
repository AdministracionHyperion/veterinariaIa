import { Injectable } from '@nestjs/common';
import * as admin from 'firebase-admin';
import { FirebaseService } from '../../common/firebase/firebase.service';
import { COLLECTIONS } from '../../common/firebase/collections';
import { AuthUser } from '../../common/auth/auth-user.interface';
import {
  SYSTEM_CATALOG_CONFIG,
  SYSTEM_CONFIG,
  SYSTEM_CONFIG_DOC_ID,
  SYSTEM_CONFIG_KEYS,
  SYSTEM_OPERATIONAL_CONFIG,
  SystemCatalogConfig,
  SystemConfig,
  SystemOperationalConfig,
} from './system-config';
import { AuditoriaService } from './auditoria.service';
import { PHASE2_CAPABILITIES, Phase2Capability } from './phase2-capabilities';
import type { VacunaCatalogoBase } from '../vacunas/catalogo-vacunas';

export interface JobsLastRunStatus {
  ranAt?: string;
  ok?: boolean;
  durationMs?: number;
  created?: number;
  skipped?: number;
  updated?: number;
  errors?: number;
  events?: number;
  errorDetails?: Array<{ kind: string; resourceType: string; error: string }>;
}

export interface SystemConfigPublicView {
  defaults: SystemConfig;
  operational: SystemOperationalConfig;
  catalogoVacunasBase: VacunaCatalogoBase[];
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
      lastRun?: JobsLastRunStatus;
    };
  };
  phase2: readonly Phase2Capability[];
  notes: string[];
}

type SystemConfigStored = Partial<SystemConfig> &
  Partial<SystemCatalogConfig> &
  Partial<SystemOperationalConfig> & {
    jobsLastRun?: JobsLastRunStatus;
  };

@Injectable()
export class SystemConfigService {
  constructor(
    private readonly firebase: FirebaseService,
    private readonly auditoria?: AuditoriaService,
  ) {}

  async obtener(): Promise<SystemConfigPublicView> {
    const stored = await this.leerPersistida();
    return this.toPublicView(stored);
  }

  async obtenerEfectiva(): Promise<SystemConfig> {
    const stored = await this.leerPersistida();
    return this.mergeDefaults(stored);
  }

  async obtenerCatalogoVacunasBase(): Promise<VacunaCatalogoBase[]> {
    const stored = await this.leerPersistida();
    return this.mergeCatalogo(stored).catalogoVacunasBase;
  }

  async actualizar(
    input: Partial<SystemConfig & SystemOperationalConfig & SystemCatalogConfig>,
    user: AuthUser,
  ): Promise<SystemConfigPublicView> {
    const payload = this.pickAllowed(input);
    if (!Object.keys(payload).length) {
      return this.obtener();
    }

    await this.configRef().set(
      {
        ...payload,
        actualizadoEn: admin.firestore.FieldValue.serverTimestamp(),
        actualizadoPor: user.uid,
        ...(user.email ? { actualizadoPorEmail: user.email } : {}),
      },
      { merge: true },
    );

    await this.auditoria?.registrar({
      accion: 'configuracion.global.actualizar',
      actorUid: user.uid,
      orgId: null,
      recurso: SYSTEM_CONFIG_DOC_ID,
      meta: { campos: Object.keys(payload) },
    });

    return this.obtener();
  }

  async registrarJobsRun(status: JobsLastRunStatus): Promise<void> {
    await this.configRef().set(
      {
        jobsLastRun: status,
        jobsActualizadoEn: admin.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true },
    );
  }

  private configRef() {
    return this.firebase.firestore.collection(COLLECTIONS.configuracion).doc(SYSTEM_CONFIG_DOC_ID);
  }

  private async leerPersistida(): Promise<SystemConfigStored> {
    const snap = await this.configRef().get();
    if (!snap.exists) return {};
    return (snap.data() ?? {}) as SystemConfigStored;
  }

  private mergeDefaults(stored: SystemConfigStored): SystemConfig {
    return SYSTEM_CONFIG_KEYS.reduce<SystemConfig>(
      (acc, key) => {
        const value = stored[key];
        if (typeof value === 'number' && Number.isFinite(value)) {
          acc[key] = value;
        }
        return acc;
      },
      { ...SYSTEM_CONFIG },
    );
  }

  private mergeOperational(stored: SystemConfigStored): SystemOperationalConfig {
    return {
      ...SYSTEM_OPERATIONAL_CONFIG,
      ...(typeof stored.schedulerAutoRunEnabled === 'boolean'
        ? { schedulerAutoRunEnabled: stored.schedulerAutoRunEnabled }
        : {}),
    };
  }

  private pickAllowed(
    input: Partial<SystemConfig & SystemOperationalConfig & SystemCatalogConfig>,
  ): Partial<SystemConfig & SystemOperationalConfig & SystemCatalogConfig> {
    const payload: Partial<SystemConfig & SystemOperationalConfig & SystemCatalogConfig> = {};
    for (const key of SYSTEM_CONFIG_KEYS) {
      const value = input[key];
      if (typeof value === 'number' && Number.isFinite(value)) {
        payload[key] = value;
      }
    }
    const catalogo = this.normalizarCatalogo(input.catalogoVacunasBase);
    if (catalogo) {
      payload.catalogoVacunasBase = catalogo;
    }
    if (typeof input.schedulerAutoRunEnabled === 'boolean') {
      payload.schedulerAutoRunEnabled = input.schedulerAutoRunEnabled;
    }
    return payload;
  }

  private mergeCatalogo(stored: SystemConfigStored): SystemCatalogConfig {
    return {
      catalogoVacunasBase:
        this.normalizarCatalogo(stored.catalogoVacunasBase) ??
        SYSTEM_CATALOG_CONFIG.catalogoVacunasBase,
    };
  }

  private normalizarCatalogo(input: unknown): VacunaCatalogoBase[] | undefined {
    if (!Array.isArray(input)) return undefined;
    const especies = new Set(['perro', 'gato', 'ave', 'reptil', 'otro']);
    const usados = new Set<string>();
    const catalogo: VacunaCatalogoBase[] = [];
    for (const item of input) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
      const record = item as Record<string, unknown>;
      const codigo = typeof record.codigo === 'string' ? record.codigo.trim() : '';
      const especie = typeof record.especie === 'string' ? record.especie.trim() : '';
      const nombre = typeof record.nombre === 'string' ? record.nombre.trim() : '';
      const descripcion = typeof record.descripcion === 'string' ? record.descripcion.trim() : '';
      const intervalo = record.intervaloDias;
      if (!codigo || usados.has(codigo) || !especies.has(especie) || !nombre || !descripcion) {
        continue;
      }
      usados.add(codigo);
      const out: VacunaCatalogoBase = {
        codigo: codigo.slice(0, 80),
        especie: especie as VacunaCatalogoBase['especie'],
        nombre: nombre.slice(0, 120),
        descripcion: descripcion.slice(0, 240),
      };
      if (typeof intervalo === 'number' && Number.isFinite(intervalo) && intervalo > 0) {
        out.intervaloDias = Math.trunc(intervalo);
      }
      catalogo.push(out);
    }
    return catalogo.length > 0 ? catalogo : undefined;
  }

  private toPublicView(stored: SystemConfigStored): SystemConfigPublicView {
    const defaults = this.mergeDefaults(stored);
    const operational = this.mergeOperational(stored);
    const catalogo = this.mergeCatalogo(stored);
    const emailProviderConfigured = Boolean(
      process.env.SENDGRID_API_KEY ||
        (process.env.EMAIL_HOST && process.env.EMAIL_USER && process.env.EMAIL_PASS),
    );
    const emailMock = process.env.EMAIL_MOCK === 'true' || process.env.EMAIL_MOCK === '1';
    const wompiGlobalSecretsPresent = Boolean(
      process.env.WOMPI_PUBLIC_KEY &&
        process.env.WOMPI_PRIVATE_KEY &&
        process.env.WOMPI_EVENTS_SECRET &&
        process.env.WOMPI_INTEGRITY_SECRET,
    );

    return {
      defaults,
      operational,
      catalogoVacunasBase: catalogo.catalogoVacunasBase,
      integrations: {
        email: {
          mode: emailMock ? 'mock' : emailProviderConfigured ? 'provider_configured' : 'disabled',
          realProviderConfigured: emailProviderConfigured,
          mockAllowed: process.env.NODE_ENV !== 'production',
        },
        whatsapp: {
          mode: 'safe_link_only',
          realApiEnabled: false,
        },
        wompi: {
          mode: 'server_side_tenant_config',
          checkoutGlobalEnabled: false,
          globalSecretsPresent: wompiGlobalSecretsPresent,
          baseUrl: process.env.WOMPI_BASE_URL ?? 'https://sandbox.wompi.co/v1',
        },
        jobs: {
          queueDriver: process.env.QUEUE_DRIVER ?? 'inmemory',
          schedulerAutoRunEnabled: operational.schedulerAutoRunEnabled,
          workerGuard: 'x-worker-secret',
          workerUrlConfigured: Boolean(process.env.IA_WORKER_URL),
          ...(stored.jobsLastRun ? { lastRun: stored.jobsLastRun } : {}),
        },
      },
      phase2: PHASE2_CAPABILITIES,
      notes: [
        'Editable por Super Admin con validacion server-side y auditoria.',
        'No expone secretos ni activa proveedores externos desde el navegador.',
        'Scheduler auto-run solo declara el estado operativo; la ejecucion real sigue protegida por x-worker-secret.',
      ],
    };
  }
}
