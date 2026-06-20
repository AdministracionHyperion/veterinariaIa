import { Injectable } from '@nestjs/common';
import * as admin from 'firebase-admin';
import { FirebaseService } from '../../common/firebase/firebase.service';
import { COLLECTIONS } from '../../common/firebase/collections';
import { AuthUser } from '../../common/auth/auth-user.interface';
import {
  SYSTEM_CONFIG,
  SYSTEM_CONFIG_DOC_ID,
  SYSTEM_CONFIG_KEYS,
  SYSTEM_OPERATIONAL_CONFIG,
  SystemConfig,
  SystemOperationalConfig,
} from './system-config';
import { AuditoriaService } from './auditoria.service';
import { PHASE2_CAPABILITIES, Phase2Capability } from './phase2-capabilities';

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

  async actualizar(
    input: Partial<SystemConfig & SystemOperationalConfig>,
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
    input: Partial<SystemConfig & SystemOperationalConfig>,
  ): Partial<SystemConfig & SystemOperationalConfig> {
    const payload: Partial<SystemConfig & SystemOperationalConfig> = {};
    for (const key of SYSTEM_CONFIG_KEYS) {
      const value = input[key];
      if (typeof value === 'number' && Number.isFinite(value)) {
        payload[key] = value;
      }
    }
    if (typeof input.schedulerAutoRunEnabled === 'boolean') {
      payload.schedulerAutoRunEnabled = input.schedulerAutoRunEnabled;
    }
    return payload;
  }

  private toPublicView(stored: SystemConfigStored): SystemConfigPublicView {
    const defaults = this.mergeDefaults(stored);
    const operational = this.mergeOperational(stored);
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
