import { Injectable } from '@nestjs/common';
import * as admin from 'firebase-admin';
import { FirebaseService } from '../../common/firebase/firebase.service';
import { COLLECTIONS } from '../../common/firebase/collections';
import { AuthUser } from '../../common/auth/auth-user.interface';

export type TipoNotificacion =
  | 'bienvenida'
  | 'cita_recordatorio'
  | 'vacunas_pendientes'
  | 'consumo_80'
  | 'consumo_100'
  | 'suscripcion_por_vencer'
  | 'pago_confirmado'
  | 'cuenta_bloqueada'
  | 'cuenta_suspendida'
  | 'invitacion_aceptada';

export interface NotificacionInput {
  destinatarioUid: string;
  orgId?: string | null;
  tipo: TipoNotificacion;
  titulo: string;
  cuerpo: string;
}

// Notificaciones in-app (canal Fase 1 junto al email). Append por el backend; el cliente
// solo lee las suyas y las marca como leidas. (WhatsApp/SMS automaticos = Fase 2, NO aqui).
@Injectable()
export class NotificacionesService {
  constructor(private readonly firebase: FirebaseService) {}

  private get col(): admin.firestore.CollectionReference {
    return this.firebase.firestore.collection(COLLECTIONS.notificaciones);
  }

  async crear(input: NotificacionInput): Promise<{ id: string }> {
    const ref = this.col.doc();
    await ref.set({
      destinatarioUid: input.destinatarioUid,
      orgId: input.orgId ?? null,
      tipo: input.tipo,
      titulo: input.titulo,
      cuerpo: input.cuerpo,
      leida: false,
      creadoEn: admin.firestore.FieldValue.serverTimestamp(),
    });
    return { id: ref.id };
  }

  async listar(user: AuthUser, soloNoLeidas = false): Promise<Record<string, unknown>[]> {
    const snap = await this.col.where('destinatarioUid', '==', user.uid).get();
    const items: Record<string, unknown>[] = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Record<string, unknown>),
    }));
    return soloNoLeidas ? items.filter((n) => n.leida === false) : items;
  }

  // Notifica a todos los admins de una entidad (best-effort): busca miembros admin del orgId
  // y crea una notificacion para cada uno. Si no hay orgId, no hace nada.
  async notificarAdminsEntidad(
    orgId: string | undefined | null,
    tipo: TipoNotificacion,
    titulo: string,
    cuerpo: string,
  ): Promise<void> {
    if (!orgId) return;
    const snap = await this.firebase.firestore
      .collection(COLLECTIONS.miembros)
      .where('orgId', '==', orgId)
      .where('rol', '==', 'admin')
      .get();
    await Promise.all(
      snap.docs.map((d) => this.crear({ destinatarioUid: d.id, orgId, tipo, titulo, cuerpo })),
    );
  }

  async marcarLeida(id: string, user: AuthUser): Promise<{ ok: true }> {
    const ref = this.col.doc(id);
    const snap = await ref.get();
    // solo el destinatario marca la suya.
    if (snap.exists && (snap.data() ?? {}).destinatarioUid === user.uid) {
      await ref.set({ leida: true }, { merge: true });
    }
    return { ok: true };
  }
}
