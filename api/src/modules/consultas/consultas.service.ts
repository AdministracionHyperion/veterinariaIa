import { BadRequestException, Injectable } from '@nestjs/common';
import * as admin from 'firebase-admin';
import { FirebaseService } from '../../common/firebase/firebase.service';
import { COLLECTIONS } from '../../common/firebase/collections';
import { ConsultasRepository } from './consultas.repository';
import { AuthUser } from '../../common/auth/auth-user.interface';
import { assertAcceso } from '../../common/auth/access';
import { ConsumoService, EstadoConsumo } from '../saas/consumo.service';
import { SuscripcionesService } from '../saas/suscripciones.service';

export interface AprobarResult {
  estado: 'aprobada';
  consumo: EstadoConsumo | null;
}

// Reglas de la historia (PDF §2.5 / §3.5):
//  - aprobar: pasa de borrador -> aprobada (solo lectura), propaga peso/talla al paciente y
//    DESCUENTA 1 del consumo del plan. Una historia ya aprobada es inmutable e idempotente
//    (re-aprobar NO descuenta de nuevo).
//  - enmienda: corregir una aprobada NO sobrescribe; crea un documento de enmienda enlazado.
@Injectable()
export class ConsultasService {
  constructor(
    private readonly firebase: FirebaseService,
    private readonly consultas: ConsultasRepository,
    private readonly consumo: ConsumoService,
    private readonly subs: SuscripcionesService,
  ) {}

  async aprobar(consultaId: string, user: AuthUser): Promise<AprobarResult> {
    const consulta = await this.consultas.getById(consultaId);
    assertAcceso(user, consulta);

    // idempotencia: si ya esta aprobada, no re-descontamos ni re-escribimos.
    if (consulta.estado === 'aprobada') {
      return { estado: 'aprobada', consumo: null };
    }
    if (consulta.estado !== 'borrador') {
      throw new BadRequestException(
        `Solo se puede aprobar una historia en estado 'borrador' (actual: ${consulta.estado ?? 'desconocido'}).`,
      );
    }

    await this.consultas.update(consultaId, { estado: 'aprobada' });
    await this.propagarSignos(consultaId, consulta.pacienteId);

    // descuento del plan al aprobar.
    const limite = await this.subs.limiteHistoriasMes(user);
    const consumo = await this.consumo.registrarUso(user, limite);
    return { estado: 'aprobada', consumo };
  }

  async crearEnmienda(
    consultaId: string,
    user: AuthUser,
    contenido: Record<string, unknown>,
  ): Promise<{ enmiendaId: string }> {
    const consulta = await this.consultas.getById(consultaId);
    assertAcceso(user, consulta);
    if (consulta.estado !== 'aprobada') {
      throw new BadRequestException('Solo se enmiendan historias aprobadas.');
    }
    const ref = this.firebase.firestore.collection(COLLECTIONS.enmiendas).doc();
    await ref.set({
      consultaIdOrigen: consultaId,
      orgId: consulta.orgId ?? null,
      veterinarioId: consulta.veterinarioId ?? null,
      autorUid: user.uid,
      contenido,
      creadoEn: admin.firestore.FieldValue.serverTimestamp(),
    });
    return { enmiendaId: ref.id };
  }

  // Propaga peso/talla de los signos vitales de la consulta al paciente (ultimoPeso/ultimaTalla).
  private async propagarSignos(consultaId: string, pacienteId?: string): Promise<void> {
    if (!pacienteId) return;
    const snap = await this.firebase.firestore.collection(COLLECTIONS.consultas).doc(consultaId).get();
    const data = (snap.data() ?? {}) as Record<string, unknown>;
    const sv = (data.signosVitales ?? {}) as Record<string, unknown>;
    const updates: Record<string, number> = {};
    if (typeof sv.peso === 'number') updates.ultimoPeso = sv.peso;
    const talla = sv.talla ?? sv.altura;
    if (typeof talla === 'number') updates.ultimaTalla = talla;
    if (Object.keys(updates).length > 0) {
      await this.firebase.firestore.collection(COLLECTIONS.pacientes).doc(pacienteId).set(updates, {
        merge: true,
      });
    }
  }
}
