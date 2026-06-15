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

  // mapeo defensivo: solo extraemos campos conocidos y con el tipo esperado.
  fromSnap(
    snap:
      | admin.firestore.DocumentSnapshot
      | admin.firestore.QueryDocumentSnapshot,
  ): ConsultaDoc {
    const d = (snap.data() ?? {}) as Record<string, unknown>;
    const str = (v: unknown): string | undefined => (typeof v === 'string' ? v : undefined);
    return {
      id: snap.id,
      numeroHC: str(d.numeroHC),
      pacienteId: str(d.pacienteId),
      veterinarioId: str(d.veterinarioId),
      orgId: str(d.orgId),
      estado: str(d.estado) as ConsultaDoc['estado'],
      audioUrl: str(d.audioUrl),
      audioPath: str(d.audioPath),
      transcripcion: str(d.transcripcion),
    };
  }
}
