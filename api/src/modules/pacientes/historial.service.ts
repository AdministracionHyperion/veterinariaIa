import { Injectable } from '@nestjs/common';
import * as admin from 'firebase-admin';
import { FirebaseService } from '../../common/firebase/firebase.service';
import { COLLECTIONS } from '../../common/firebase/collections';
import { PacientesService } from './pacientes.service';
import { AuthUser } from '../../common/auth/auth-user.interface';
import { PacienteDoc } from './paciente.types';

export interface HistorialClinico {
  paciente: PacienteDoc;
  consultas: Record<string, unknown>[];
  vacunas: Record<string, unknown>[];
  citas: Record<string, unknown>[];
}

// Consolida el historial clinico de un paciente: sus consultas, vacunas y citas.
// El acceso al paciente ya valida tenant; las sub-consultas se filtran por pacienteId.
@Injectable()
export class HistorialService {
  constructor(
    private readonly firebase: FirebaseService,
    private readonly pacientes: PacientesService,
  ) {}

  async consolidar(pacienteId: string, user: AuthUser): Promise<HistorialClinico> {
    const paciente = await this.pacientes.obtener(pacienteId, user);
    const [consultas, vacunas, citas] = await Promise.all([
      this.porPaciente(COLLECTIONS.consultas, pacienteId),
      this.porPaciente(COLLECTIONS.vacunas, pacienteId),
      this.porPaciente(COLLECTIONS.citas, pacienteId),
    ]);
    return { paciente, consultas, vacunas, citas };
  }

  private async porPaciente(col: string, pacienteId: string): Promise<Record<string, unknown>[]> {
    const snap: admin.firestore.QuerySnapshot = await this.firebase.firestore
      .collection(col)
      .where('pacienteId', '==', pacienteId)
      .get();
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) }));
  }
}
