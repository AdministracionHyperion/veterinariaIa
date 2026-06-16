import { Injectable, NotFoundException } from '@nestjs/common';
import * as admin from 'firebase-admin';
import { FirebaseService } from '../../common/firebase/firebase.service';
import {
  COLLECTIONS,
  contadorPacDocId,
  formatoPacId,
} from '../../common/firebase/collections';
import { PacienteDoc } from './paciente.types';

// Acceso a Firestore para pacientes. Sin 'any': mapeo defensivo del snapshot.
@Injectable()
export class PacientesRepository {
  constructor(private readonly firebase: FirebaseService) {}

  private get col(): admin.firestore.CollectionReference {
    return this.firebase.firestore.collection(COLLECTIONS.pacientes);
  }

  ref(id: string): admin.firestore.DocumentReference {
    return this.col.doc(id);
  }

  async getById(id: string): Promise<PacienteDoc> {
    const snap = await this.ref(id).get();
    if (!snap.exists) throw new NotFoundException(`Paciente ${id} no existe.`);
    return this.fromSnap(snap);
  }

  // Crea el paciente y asigna un id legible (PAC-000256) atomico por clinica.
  async crear(data: Omit<PacienteDoc, 'id' | 'codigo'>, tenant: string): Promise<PacienteDoc> {
    const db = this.firebase.firestore;
    const nuevoRef = this.col.doc();
    const contadorRef = db.collection(COLLECTIONS.configuracion).doc(contadorPacDocId(tenant));

    const codigo = await db.runTransaction(async (tx) => {
      const snap = await tx.get(contadorRef);
      const actual = snap.exists ? this.leerUltimo(snap) : 0;
      const nuevo = actual + 1;
      tx.set(contadorRef, { ultimo: nuevo, orgId: tenant }, { merge: true });
      tx.set(nuevoRef, {
        ...data,
        codigo: formatoPacId(nuevo),
        creadoEn: admin.firestore.FieldValue.serverTimestamp(),
        deletedAt: null,
      });
      return formatoPacId(nuevo);
    });

    return { ...(data as PacienteDoc), id: nuevoRef.id, codigo, deletedAt: null };
  }

  async actualizar(id: string, data: Partial<PacienteDoc>): Promise<void> {
    await this.ref(id).set(data, { merge: true });
  }

  // Soft delete: marca deletedAt, NUNCA borra fisicamente.
  async softDelete(id: string): Promise<void> {
    await this.ref(id).set(
      { deletedAt: admin.firestore.FieldValue.serverTimestamp() },
      { merge: true },
    );
  }

  // Lista por tenant excluyendo eliminados (deletedAt == null).
  async listar(tenant: { orgId?: string; uid?: string }): Promise<PacienteDoc[]> {
    let q: admin.firestore.Query = this.col;
    if (tenant.orgId) q = q.where('orgId', '==', tenant.orgId);
    else if (tenant.uid) q = q.where('veterinarioId', '==', tenant.uid);
    const snap = await q.get();
    return snap.docs
      .map((d) => this.fromSnap(d))
      .filter((p) => p.deletedAt == null);
  }

  private leerUltimo(snap: admin.firestore.DocumentSnapshot): number {
    const v = (snap.data() ?? {}).ultimo;
    return typeof v === 'number' ? v : 0;
  }

  fromSnap(
    snap: admin.firestore.DocumentSnapshot | admin.firestore.QueryDocumentSnapshot,
  ): PacienteDoc {
    const d = (snap.data() ?? {}) as Record<string, unknown>;
    const str = (v: unknown): string | undefined => (typeof v === 'string' ? v : undefined);
    const numv = (v: unknown): number | undefined => (typeof v === 'number' ? v : undefined);
    const deletedRaw = d.deletedAt;
    return {
      id: snap.id,
      codigo: str(d.codigo),
      orgId: str(d.orgId),
      veterinarioId: str(d.veterinarioId),
      nombre: str(d.nombre) ?? '',
      especie: str(d.especie),
      raza: str(d.raza),
      fechaNacimiento: str(d.fechaNacimiento),
      edad: str(d.edad),
      sexo: str(d.sexo) as PacienteDoc['sexo'],
      estadoReproductivo: str(d.estadoReproductivo) as PacienteDoc['estadoReproductivo'],
      color: str(d.color),
      chip: str(d.chip),
      foto: str(d.foto),
      propietario: (d.propietario as PacienteDoc['propietario']) ?? undefined,
      notas: str(d.notas),
      ultimoPeso: numv(d.ultimoPeso),
      ultimaTalla: numv(d.ultimaTalla),
      // deletedAt puede ser Timestamp (truthy) o null/undefined.
      deletedAt: deletedRaw == null ? null : (deletedRaw as PacienteDoc['deletedAt']),
    };
  }
}
