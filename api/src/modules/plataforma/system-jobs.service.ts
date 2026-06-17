import { Injectable } from '@nestjs/common';
import * as admin from 'firebase-admin';
import { FirebaseService } from '../../common/firebase/firebase.service';
import { COLLECTIONS } from '../../common/firebase/collections';
import { EstadoSuscripcion } from '../saas/suscripcion.state';
import { NotificacionesService, TipoNotificacion } from './notificaciones.service';
import { AuditoriaService } from './auditoria.service';
import { calcularEstadoVacuna } from '../vacunas/vacuna.types';

export type SystemJobKind =
  | 'suscripcion_por_vencer'
  | 'suscripcion_vencida'
  | 'suscripcion_bloqueada_mora'
  | 'trial_finalizado'
  | 'cita_dia_anterior'
  | 'cita_proximas_2h'
  | 'vacuna_proxima'
  | 'vacuna_vencida'
  | 'vacunas_resumen_semanal';

export interface SystemJobEvent {
  id: string;
  kind: SystemJobKind;
  resourceId: string;
  period: string;
  orgId?: string | null;
  destinatarioUid?: string | null;
  targetEstado?: EstadoSuscripcion;
  meta?: Record<string, unknown>;
}

interface SubscriptionLike {
  id: string;
  estado?: EstadoSuscripcion;
  orgId?: string;
  veterinarioId?: string;
  vigenteHasta?: string;
  trialHasta?: string;
}

interface CitaLike {
  id: string;
  estado?: string;
  fecha?: string;
  orgId?: string;
  veterinarioId?: string;
  pacienteNombre?: string;
}

interface VacunaLike {
  id: string;
  orgId?: string;
  veterinarioId?: string;
  accountId?: string;
  pacienteId?: string;
  nombre?: string;
  proximaDosis?: string;
}

const MS_DIA = 24 * 60 * 60 * 1000;

export function jobEventKey(kind: SystemJobKind, resourceId: string, period: string): string {
  return `${kind}_${resourceId}_${period}`.replace(/[^a-zA-Z0-9_-]/g, '_');
}

export function dayPeriod(fecha: Date): string {
  return fecha.toISOString().slice(0, 10);
}

export function weekPeriod(fecha: Date): string {
  const start = new Date(Date.UTC(fecha.getUTCFullYear(), 0, 1));
  const day = Math.floor((fecha.getTime() - start.getTime()) / MS_DIA);
  const week = Math.floor(day / 7) + 1;
  return `${fecha.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

export function planificarSuscripcionJobs(
  subs: SubscriptionLike[],
  hoy = new Date(),
): SystemJobEvent[] {
  const eventos: SystemJobEvent[] = [];
  const enTresDias = hoy.getTime() + 3 * MS_DIA;
  for (const sub of subs) {
    const base = {
      resourceId: sub.id,
      orgId: sub.orgId ?? null,
      destinatarioUid: sub.veterinarioId ?? null,
    };
    const vigente = parseDate(sub.vigenteHasta);
    if (sub.estado === 'trial_activa') {
      const trial = parseDate(sub.trialHasta);
      if (trial && trial.getTime() < hoy.getTime()) {
        eventos.push(evento('trial_finalizado', base, dayPeriod(hoy), 'bloqueado_fin_trial'));
      }
    }
    if (!vigente) continue;
    if ((sub.estado === 'activa' || sub.estado === 'trial_activa') && vigente.getTime() >= hoy.getTime() && vigente.getTime() <= enTresDias) {
      eventos.push(evento('suscripcion_por_vencer', base, dayPeriod(vigente), 'por_vencer'));
    }
    if ((sub.estado === 'activa' || sub.estado === 'por_vencer') && vigente.getTime() < hoy.getTime()) {
      eventos.push(evento('suscripcion_vencida', base, dayPeriod(hoy), 'vencida'));
    }
    const diasMora = Math.floor((hoy.getTime() - vigente.getTime()) / MS_DIA);
    if (sub.estado === 'vencida' && diasMora >= 5) {
      eventos.push(evento('suscripcion_bloqueada_mora', base, dayPeriod(hoy), 'bloqueada_mora'));
    }
  }
  return eventos;
}

export function planificarCitaJobs(citas: CitaLike[], hoy = new Date()): SystemJobEvent[] {
  const eventos: SystemJobEvent[] = [];
  for (const cita of citas) {
    if (cita.estado && cita.estado !== 'programada') continue;
    const fecha = parseDate(cita.fecha);
    if (!fecha) continue;
    const diff = fecha.getTime() - hoy.getTime();
    if (diff <= 0) continue;
    const base = {
      resourceId: cita.id,
      orgId: cita.orgId ?? null,
      destinatarioUid: cita.veterinarioId ?? null,
      meta: { pacienteNombre: cita.pacienteNombre, fecha: cita.fecha },
    };
    if (diff <= 2 * 60 * 60 * 1000) {
      eventos.push(evento('cita_proximas_2h', base, `${dayPeriod(fecha)}T${String(fecha.getUTCHours()).padStart(2, '0')}`));
    } else if (diff <= MS_DIA) {
      eventos.push(evento('cita_dia_anterior', base, dayPeriod(fecha)));
    }
  }
  return eventos;
}

export function planificarVacunaJobs(vacunas: VacunaLike[], hoy = new Date()): SystemJobEvent[] {
  const eventos: SystemJobEvent[] = [];
  const resumen = new Map<string, { orgId?: string | null; destinatarioUid?: string | null; total: number }>();
  for (const vacuna of vacunas) {
    const estado = calcularEstadoVacuna(vacuna.proximaDosis, hoy);
    if (estado === 'al_dia') continue;
    const kind: SystemJobKind = estado === 'vencida' ? 'vacuna_vencida' : 'vacuna_proxima';
    const base = {
      resourceId: vacuna.id,
      orgId: vacuna.orgId ?? null,
      destinatarioUid: vacuna.veterinarioId ?? null,
      meta: { nombre: vacuna.nombre, pacienteId: vacuna.pacienteId, proximaDosis: vacuna.proximaDosis },
    };
    eventos.push(evento(kind, base, dayPeriod(hoy)));
    const scope = vacuna.orgId ?? vacuna.accountId ?? vacuna.veterinarioId ?? 'sin_scope';
    const prev = resumen.get(scope) ?? { orgId: vacuna.orgId ?? null, destinatarioUid: vacuna.veterinarioId ?? null, total: 0 };
    prev.total += 1;
    resumen.set(scope, prev);
  }
  for (const [scope, data] of resumen.entries()) {
    eventos.push(
      evento(
        'vacunas_resumen_semanal',
        {
          resourceId: scope,
          orgId: data.orgId ?? null,
          destinatarioUid: data.destinatarioUid ?? null,
          meta: { total: data.total },
        },
        weekPeriod(hoy),
      ),
    );
  }
  return eventos;
}

@Injectable()
export class SystemJobsService {
  constructor(
    private readonly firebase: FirebaseService,
    private readonly notificaciones: NotificacionesService,
    private readonly auditoria: AuditoriaService,
  ) {}

  async ejecutar(hoy = new Date()): Promise<{ created: number; skipped: number; events: SystemJobEvent[] }> {
    const [subs, citas, vacunas] = await Promise.all([
      this.listarColeccion<SubscriptionLike>(COLLECTIONS.suscripciones),
      this.listarColeccion<CitaLike>(COLLECTIONS.citas),
      this.listarColeccion<VacunaLike>(COLLECTIONS.vacunas),
    ]);
    const events = [
      ...planificarSuscripcionJobs(subs, hoy),
      ...planificarCitaJobs(citas, hoy),
      ...planificarVacunaJobs(vacunas, hoy),
    ];
    let created = 0;
    let skipped = 0;
    for (const event of events) {
      if (await this.registrarEvento(event)) {
        created += 1;
        await this.aplicarEvento(event);
      } else {
        skipped += 1;
      }
    }
    return { created, skipped, events };
  }

  private async listarColeccion<T extends { id: string }>(collection: string): Promise<T[]> {
    const snap = await this.firebase.firestore.collection(collection).get();
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<T, 'id'>) }) as T);
  }

  private async registrarEvento(event: SystemJobEvent): Promise<boolean> {
    const ref = this.firebase.firestore.collection(COLLECTIONS.jobEventos).doc(event.id);
    return this.firebase.firestore.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      if (snap.exists) return false;
      tx.set(ref, { ...event, creadoEn: admin.firestore.FieldValue.serverTimestamp() });
      return true;
    });
  }

  private async aplicarEvento(event: SystemJobEvent): Promise<void> {
    if (event.targetEstado) {
      await this.firebase.firestore
        .collection(COLLECTIONS.suscripciones)
        .doc(event.resourceId)
        .set({ estado: event.targetEstado }, { merge: true });
    }
    const notification = this.notificacionPara(event);
    if (notification && event.destinatarioUid) {
      await this.notificaciones.crear({
        destinatarioUid: event.destinatarioUid,
        orgId: event.orgId ?? null,
        ...notification,
      });
    }
    await this.auditoria.registrar({
      accion: 'job.sistema',
      actorUid: 'sistema',
      orgId: event.orgId ?? null,
      recurso: event.id,
      meta: { kind: event.kind, resourceId: event.resourceId, period: event.period },
    });
    if (event.kind === 'suscripcion_bloqueada_mora' || event.kind === 'trial_finalizado') {
      await this.auditoria.registrar({
        accion: 'cuenta.bloquear',
        actorUid: 'sistema',
        orgId: event.orgId ?? null,
        recurso: event.resourceId,
        meta: { kind: event.kind, estado: event.targetEstado },
      });
    }
  }

  private notificacionPara(event: SystemJobEvent): { tipo: TipoNotificacion; titulo: string; cuerpo: string } | null {
    switch (event.kind) {
      case 'suscripcion_por_vencer':
        return { tipo: 'suscripcion_por_vencer', titulo: 'Suscripcion por vencer', cuerpo: 'Tu suscripcion esta cerca de vencer.' };
      case 'suscripcion_bloqueada_mora':
      case 'trial_finalizado':
        return { tipo: 'cuenta_bloqueada', titulo: 'Cuenta bloqueada', cuerpo: 'La cuenta requiere regularizacion para operar.' };
      case 'cita_dia_anterior':
        return { tipo: 'cita_recordatorio', titulo: 'Cita manana', cuerpo: 'Tienes una cita programada para las proximas 24 horas.' };
      case 'cita_proximas_2h':
        return { tipo: 'cita_recordatorio', titulo: 'Cita proxima', cuerpo: 'Tienes una cita en las proximas 2 horas.' };
      case 'vacuna_proxima':
      case 'vacuna_vencida':
      case 'vacunas_resumen_semanal':
        return { tipo: 'vacunas_pendientes', titulo: 'Vacunas pendientes', cuerpo: 'Hay vacunas proximas o vencidas para revisar.' };
      case 'suscripcion_vencida':
        return { tipo: 'suscripcion_por_vencer', titulo: 'Suscripcion vencida', cuerpo: 'La suscripcion vencio y requiere pago.' };
      default:
        return null;
    }
  }
}

function evento(
  kind: SystemJobKind,
  base: Omit<SystemJobEvent, 'id' | 'kind' | 'period'>,
  period: string,
  targetEstado?: EstadoSuscripcion,
): SystemJobEvent {
  return {
    ...base,
    kind,
    period,
    targetEstado,
    id: jobEventKey(kind, base.resourceId, period),
  };
}

function parseDate(value: string | undefined): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}
