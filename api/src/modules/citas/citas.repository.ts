import { Injectable, NotFoundException } from '@nestjs/common';
import * as admin from 'firebase-admin';
import { FirebaseService } from '../../common/firebase/firebase.service';
import { COLLECTIONS } from '../../common/firebase/collections';
import { CitaDoc, EstadoCita } from './cita.types';

@Injectable()
export class CitasRepository {
  constructor(private readonly firebase: FirebaseService) {}

  private get col(): admin.firestore.CollectionReference {
    return this.firebase.firestore.collection(COLLECTIONS.citas);
  }

  ref(id: string): admin.firestore.DocumentReference {
    return this.col.doc(id);
  }

  async getById(id: string): Promise<CitaDoc> {
    const snap = await this.ref(id).get();
    if (!snap.exists) throw new NotFoundException(`Cita ${id} no existe.`);
    return this.fromSnap(snap);
  }

  async crear(data: Omit<CitaDoc, 'id'>): Promise<CitaDoc> {
    const ref = this.col.doc();
    await ref.set({
      ...data,
      creadoEn: admin.firestore.FieldValue.serverTimestamp(),
      actualizadoEn: admin.firestore.FieldValue.serverTimestamp(),
    });
    return { ...data, id: ref.id };
  }

  async actualizar(id: string, data: Partial<CitaDoc>): Promise<void> {
    await this.ref(id).set(
      { ...data, actualizadoEn: admin.firestore.FieldValue.serverTimestamp() },
      { merge: true },
    );
  }

  // Lista por tenant. NO filtra canceladas: una cita cancelada permanece en historial.
  async listar(tenant: { orgId?: string; uid?: string }): Promise<CitaDoc[]> {
    let q: admin.firestore.Query = this.col;
    if (tenant.orgId) q = q.where('orgId', '==', tenant.orgId);
    else if (tenant.uid) q = q.where('veterinarioId', '==', tenant.uid);
    const snap = await q.get();
    return snap.docs.map((d) => this.fromSnap(d));
  }

  fromSnap(
    snap: admin.firestore.DocumentSnapshot | admin.firestore.QueryDocumentSnapshot,
  ): CitaDoc {
    const d = (snap.data() ?? {}) as Record<string, unknown>;
    const str = (v: unknown): string | undefined => (typeof v === 'string' ? v : undefined);
    return {
      id: snap.id,
      orgId: str(d.orgId),
      veterinarioId: str(d.veterinarioId),
      pacienteId: str(d.pacienteId),
      pacienteNombre: str(d.pacienteNombre),
      propietarioNombre: str(d.propietarioNombre),
      propietarioTelefono: str(d.propietarioTelefono),
      motivo: str(d.motivo),
      titulo: str(d.titulo) ?? '',
      fecha: str(d.fecha) ?? '',
      estado: (str(d.estado) as EstadoCita) ?? 'programada',
      consultaId: str(d.consultaId),
      historiaClinicaId: str(d.historiaClinicaId),
      notas: str(d.notas),
      creadoEn: d.creadoEn,
      actualizadoEn: d.actualizadoEn,
    };
  }
}
