import { Injectable, NotFoundException } from '@nestjs/common';
import * as admin from 'firebase-admin';
import { FirebaseService } from '../../common/firebase/firebase.service';
import { COLLECTIONS } from '../../common/firebase/collections';
import { ConsultaDoc } from './consulta.types';

// Acceso a Firestore para consultas. Tipado, sin 'any': mapeamos el snapshot a ConsultaDoc.
@Injectable()
export class ConsultasRepository {
  constructor(private readonly firebase: FirebaseService) {}

  private get col(): admin.firestore.CollectionReference {
    return this.firebase.firestore.collection(COLLECTIONS.consultas);
  }

  ref(id: string): admin.firestore.DocumentReference {
    return this.col.doc(id);
  }

  async getById(id: string): Promise<ConsultaDoc> {
    const snap = await this.ref(id).get();
    if (!snap.exists) {
      throw new NotFoundException(`Consulta ${id} no existe.`);
    }
    return this.fromSnap(snap);
  }

  async update(id: string, data: Partial<ConsultaDoc>): Promise<void> {
    await this.ref(id).set(data, { merge: true });
  }

  // merge de campos que no estan en ConsultaDoc (ej. soap, signosVitales). Tipado como
  // Record para no abrir 'any', pero permitiendo el shape libre que escribe el pipeline IA.
  async mergeRaw(id: string, data: Record<string, unknown>): Promise<void> {
    await this.ref(id).set(data, { merge: true });
  }

  async eliminar(id: string): Promise<void> {
    await this.ref(id).delete();
  }

  async crear(data: Omit<ConsultaDoc, 'id'>): Promise<ConsultaDoc> {
    const ref = this.col.doc();
    await ref.set({
      ...data,
      fechaHora: admin.firestore.FieldValue.serverTimestamp(),
      creadoEn: admin.firestore.FieldValue.serverTimestamp(),
    });
    const snap = await ref.get();
    return this.fromSnap(snap);
  }

  async listar(
    tenant: { orgId?: string; uid?: string },
    pacienteId?: string,
  ): Promise<ConsultaDoc[]> {
    let q: admin.firestore.Query = this.col;
    if (tenant.orgId) {
      q = q.where('orgId', '==', tenant.orgId);
      if (pacienteId) q = q.where('pacienteId', '==', pacienteId);
      q = q.orderBy('fechaHora', 'desc');
    } else if (tenant.uid) {
      if (pacienteId) {
        q = q
          .where('pacienteId', '==', pacienteId)
          .where('veterinarioId', '==', tenant.uid)
          .orderBy('fechaHora', 'desc');
      } else {
        q = q.where('veterinarioId', '==', tenant.uid).orderBy('fechaHora', 'desc');
      }
    } else {
      return [];
    }
    const snap = await q.get();
    return snap.docs.map((d) => this.fromSnap(d));
  }

  // mapeo defensivo: solo extraemos campos conocidos y con el tipo esperado.
  fromSnap(
    snap:
      | admin.firestore.DocumentSnapshot
      | admin.firestore.QueryDocumentSnapshot,
  ): ConsultaDoc {
    const d = (snap.data() ?? {}) as Record<string, unknown>;
    const str = (v: unknown): string | undefined => (typeof v === 'string' ? v : undefined);
    const soapRaw = d.soap;
    const soap =
      soapRaw && typeof soapRaw === 'object'
        ? (soapRaw as ConsultaDoc['soap'])
        : undefined;
    const signosRaw = d.signosVitales;
    const signosVitales =
      signosRaw && typeof signosRaw === 'object'
        ? (signosRaw as ConsultaDoc['signosVitales'])
        : undefined;
    return {
      id: snap.id,
      numeroHC: str(d.numeroHC),
      pacienteId: str(d.pacienteId),
      veterinarioId: str(d.veterinarioId),
      orgId: str(d.orgId),
      citaId: str(d.citaId),
      estado: str(d.estado) as ConsultaDoc['estado'],
      audioUrl: str(d.audioUrl),
      audioPath: str(d.audioPath),
      transcripcion: str(d.transcripcion),
      motivo: str(d.motivo),
      prioridad: str(d.prioridad) as ConsultaDoc['prioridad'],
      signosVitales,
      soap,
      fechaHora: d.fechaHora,
      creadoEn: d.creadoEn,
      actualizadoEn: d.actualizadoEn,
    };
  }
}
