import { ForbiddenException, Injectable } from '@nestjs/common';
import * as admin from 'firebase-admin';
import { FirebaseService } from '../../common/firebase/firebase.service';
import { COLLECTIONS, consumoDocId, periodoActual } from '../../common/firebase/collections';
import { AuthUser } from '../../common/auth/auth-user.interface';
import {
  consumoVeterinarioKey,
  resolveConsumoPlanOwnerFromUserV2,
  type ConsumoDimensionsV2,
  type ConsumoPlanOwnerV2,
} from './consumo-v2';

export interface EstadoConsumo {
  periodo: string;
  scopeId: string;
  usados: number;
  limite: number;
  restante: number;
  porcentaje: number;
  alcanzo80: boolean;
  bloqueado: boolean;
  planOwnerType?: string;
  planOwnerId?: string;
  veterinarioId?: string;
  usadosConsolidados?: number;
}

// Contador de consumo de historias IA por periodo (mes). El scope es la ENTIDAD si el
// usuario pertenece a una (consumo centralizado/asientos compartidos) o el veterinario
// independiente (vet_<uid>). El reinicio es automatico: al cambiar de mes cambia el docId
// (scope_YYYY-MM), asi que el periodo nuevo arranca en 0 sin job de borrado.
@Injectable()
export class ConsumoService {
  constructor(private readonly firebase: FirebaseService) {}

  scopeId(user: AuthUser): string {
    return this.resolverV2(user, periodoActual())?.scopeId ?? this.legacyScopeId(user);
  }

  private ref(scopeId: string, periodo: string): admin.firestore.DocumentReference {
    return this.firebase.firestore.collection(COLLECTIONS.consumos).doc(consumoDocId(scopeId, periodo));
  }

  private armarEstado(
    scopeId: string,
    periodo: string,
    usados: number,
    limite: number,
    extras: Partial<EstadoConsumo> = {},
  ): EstadoConsumo {
    const restante = Math.max(0, limite - usados);
    const porcentaje = limite > 0 ? Math.round((usados / limite) * 100) : 0;
    return {
      periodo,
      scopeId,
      usados,
      limite,
      restante,
      porcentaje,
      alcanzo80: limite > 0 && usados >= Math.ceil(limite * 0.8),
      bloqueado: limite > 0 && usados >= limite,
      ...extras,
    };
  }

  async estado(user: AuthUser, limite: number, hoy: Date = new Date()): Promise<EstadoConsumo> {
    const periodo = periodoActual(hoy);
    const resolved = this.resolverV2(user, periodo);
    const scopeId = resolved?.scopeId ?? this.legacyScopeId(user);
    const snap = await this.ref(scopeId, periodo).get();
    const data = snap.exists ? snap.data() ?? {} : {};
    const usadosConsolidados = Number(data.usados ?? 0);
    const usados = resolved ? this.usadosVeterinario(data, user.uid) : usadosConsolidados;
    return this.armarEstado(scopeId, periodo, usados, limite, this.estadoExtras(resolved, user, usadosConsolidados));
  }

  // ¿Puede generar IA? (bloqueo al 100%). Se chequea ANTES de arrancar el pipeline.
  async puedeGenerar(user: AuthUser, limite: number, hoy: Date = new Date()): Promise<boolean> {
    return !(await this.estado(user, limite, hoy)).bloqueado;
  }

  // Descuento atomico dentro de una transaccion (aprobar consulta). Falla si ya esta al limite.
  async reservarUsoEnTransaccion(
    tx: admin.firestore.Transaction,
    user: AuthUser,
    limite: number,
    hoy: Date = new Date(),
  ): Promise<EstadoConsumo> {
    const periodo = periodoActual(hoy);
    const resolved = this.resolverV2(user, periodo);
    const scopeId = resolved?.scopeId ?? this.legacyScopeId(user);
    const ref = this.ref(scopeId, periodo);
    const snap = await tx.get(ref);
    const data = snap.exists ? snap.data() ?? {} : {};
    const actual = resolved ? this.usadosVeterinario(data, user.uid) : Number(data.usados ?? 0);
    if (limite > 0 && actual >= limite) {
      throw new ForbiddenException(
        'Limite de historias con IA del plan alcanzado para este periodo.',
      );
    }
    const nuevo = actual + 1;
    const totalNuevo = Number(data.usados ?? 0) + 1;
    tx.set(
      ref,
      this.payloadConsumo(user, periodo, scopeId, nuevo, totalNuevo, limite, resolved),
      { merge: true },
    );
    return this.armarEstado(scopeId, periodo, nuevo, limite, this.estadoExtras(resolved, user, totalNuevo));
  }

  // Descuento del plan: ocurre al APROBAR una historia (no al crear borrador). Incrementa
  // el contador del periodo de forma atomica y devuelve el estado resultante.
  async registrarUso(user: AuthUser, limite: number, hoy: Date = new Date()): Promise<EstadoConsumo> {
    const periodo = periodoActual(hoy);
    const resolved = this.resolverV2(user, periodo);
    const scopeId = resolved?.scopeId ?? this.legacyScopeId(user);
    const ref = this.ref(scopeId, periodo);
    const db = this.firebase.firestore;

    const result = await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      const data = snap.exists ? snap.data() ?? {} : {};
      const actual = resolved ? this.usadosVeterinario(data, user.uid) : Number(data.usados ?? 0);
      const nuevo = actual + 1;
      const totalNuevo = Number(data.usados ?? 0) + 1;
      tx.set(ref, this.payloadConsumo(user, periodo, scopeId, nuevo, totalNuevo, limite, resolved), { merge: true });
      return { usados: nuevo, usadosConsolidados: totalNuevo };
    });

    return this.armarEstado(
      scopeId,
      periodo,
      result.usados,
      limite,
      this.estadoExtras(resolved, user, result.usadosConsolidados),
    );
  }

  private legacyScopeId(user: AuthUser): string {
    return user.orgId ?? `vet_${user.uid}`;
  }

  private resolverV2(user: AuthUser, periodo: string): ConsumoPlanOwnerV2 | null {
    try {
      return resolveConsumoPlanOwnerFromUserV2(user, periodo);
    } catch {
      return null;
    }
  }

  private usadosVeterinario(data: admin.firestore.DocumentData, veterinarioId: string): number {
    const key = consumoVeterinarioKey(veterinarioId);
    const veterinarios = data.veterinarios as Record<string, { usados?: unknown }> | undefined;
    return Number(veterinarios?.[key]?.usados ?? 0);
  }

  private payloadConsumo(
    user: AuthUser,
    periodo: string,
    scopeId: string,
    usadosVet: number,
    usadosConsolidados: number,
    limite: number,
    resolved: ConsumoPlanOwnerV2 | null,
  ): Record<string, unknown> {
    if (!resolved) {
      return { usados: usadosVet, limite, scopeId, orgId: user.orgId ?? null, periodo };
    }
    const vetKey = consumoVeterinarioKey(user.uid);
    const dimensiones = resolved.dimensions;
    return {
      ...resolved.write,
      usados: usadosConsolidados,
      limite,
      bloqueado: false,
      veterinarios: {
        [vetKey]: this.veterinarioConsumoPayload(user.uid, usadosVet, limite, dimensiones),
      },
      ...(dimensiones.veterinariaId
        ? {
            veterinarias: {
              [consumoVeterinarioKey(dimensiones.veterinariaId)]: {
                veterinariaId: dimensiones.veterinariaId,
                entidadId: dimensiones.entidadId,
                planOwnerType: dimensiones.planOwnerType,
                planOwnerId: dimensiones.planOwnerId,
              },
            },
          }
        : {}),
    };
  }

  private veterinarioConsumoPayload(
    veterinarioId: string,
    usados: number,
    limite: number,
    dimensiones: ConsumoDimensionsV2,
  ): Record<string, unknown> {
    return {
      veterinarioId,
      usados,
      limite,
      porcentaje: limite > 0 ? Math.min(100, Math.round((usados / limite) * 100)) : 0,
      bloqueado: limite > 0 && usados >= limite,
      accountType: dimensiones.accountType,
      accountId: dimensiones.accountId,
      entidadId: dimensiones.entidadId,
      veterinariaId: dimensiones.veterinariaId,
      planOwnerType: dimensiones.planOwnerType,
      planOwnerId: dimensiones.planOwnerId,
    };
  }

  private estadoExtras(
    resolved: ConsumoPlanOwnerV2 | null,
    user: AuthUser,
    usadosConsolidados: number,
  ): Partial<EstadoConsumo> {
    if (!resolved) return {};
    return {
      planOwnerType: resolved.planOwnerType,
      planOwnerId: resolved.planOwnerId,
      veterinarioId: user.uid,
      usadosConsolidados,
    };
  }
}
