import { Injectable, NotFoundException } from '@nestjs/common';
import * as admin from 'firebase-admin';
import { FirebaseService } from '../../common/firebase/firebase.service';
import { COLLECTIONS } from '../../common/firebase/collections';
import { VacunaDoc } from './vacuna.types';

@Injectable()
export class VacunasRepository {
  constructor(private readonly firebase: FirebaseService) {}

  private get col(): admin.firestore.CollectionReference {
    return this.firebase.firestore.collection(COLLECTIONS.vacunas);
  }

  ref(id: string): admin.firestore.DocumentReference {
    return this.col.doc(id);
  }

  async getById(id: string): Promise<VacunaDoc> {
    const snap = await this.ref(id).get();
    if (!snap.exists) throw new NotFoundException(`Vacuna ${id} no existe.`);
    return this.fromSnap(snap);
  }

  async crear(data: Omit<VacunaDoc, 'id' | 'estado'>): Promise<VacunaDoc> {
    const ref = this.col.doc();
    await ref.set({ ...data, creadoEn: admin.firestore.FieldValue.serverTimestamp() });
    return { ...data, id: ref.id };
  }

  async actualizar(id: string, data: Partial<VacunaDoc>): Promise<void> {
    await this.ref(id).set(data, { merge: true });
  }

  async eliminar(id: string): Promise<void> {
    await this.ref(id).delete();
  }

  async listarPorPaciente(pacienteId: string): Promise<VacunaDoc[]> {
    const snap = await this.col.where('pacienteId', '==', pacienteId).get();
    return snap.docs.map((d) => this.fromSnap(d));
  }

  async listarPorTenant(tenant: { orgId?: string; uid?: string }): Promise<VacunaDoc[]> {
    let q: admin.firestore.Query = this.col;
    if (tenant.orgId) q = q.where('orgId', '==', tenant.orgId);
    else if (tenant.uid) q = q.where('veterinarioId', '==', tenant.uid);
    const snap = await q.get();
    return snap.docs.map((d) => this.fromSnap(d));
  }

  fromSnap(
    snap: admin.firestore.DocumentSnapshot | admin.firestore.QueryDocumentSnapshot,
  ): VacunaDoc {
    const d = (snap.data() ?? {}) as Record<string, unknown>;
    const str = (v: unknown): string | undefined => (typeof v === 'string' ? v : undefined);
    return {
      id: snap.id,
      orgId: str(d.orgId),
      veterinarioId: str(d.veterinarioId),
      pacienteId: str(d.pacienteId) ?? '',
      nombre: str(d.nombre) ?? '',
      aplicada: str(d.aplicada),
      proximaDosis: str(d.proximaDosis),
      notas: str(d.notas),
    };
  }
}
