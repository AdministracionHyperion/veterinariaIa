import { Injectable } from '@nestjs/common';
import * as admin from 'firebase-admin';
import { FirebaseService } from '../../common/firebase/firebase.service';
import { COLLECTIONS } from '../../common/firebase/collections';
import { AuthUser } from '../../common/auth/auth-user.interface';
import { esSuperadmin } from '../../common/auth/access';

export interface Metricas {
  alcance: 'global' | 'entidad' | 'individual';
  pacientes: number;
  consultas: number;
  citas: number;
  vacunas: number;
}

// Metricas por rol (PDF §3.3):
//  - superadmin -> global (todo).
//  - admin -> su entidad (orgId).
//  - vet/asistente -> individual (sus propios docs por veterinarioId).
@Injectable()
export class MetricasService {
  constructor(private readonly firebase: FirebaseService) {}

  async resumen(user: AuthUser): Promise<Metricas> {
    const alcance = this.alcanceDe(user);
    const [pacientes, consultas, citas, vacunas] = await Promise.all([
      this.contar(COLLECTIONS.pacientes, user, alcance),
      this.contar(COLLECTIONS.consultas, user, alcance),
      this.contar(COLLECTIONS.citas, user, alcance),
      this.contar(COLLECTIONS.vacunas, user, alcance),
    ]);
    return { alcance, pacientes, consultas, citas, vacunas };
  }

  private alcanceDe(user: AuthUser): Metricas['alcance'] {
    if (esSuperadmin(user)) return 'global';
    if (user.rol === 'admin' && user.orgId) return 'entidad';
    return 'individual';
  }

  private async contar(
    col: string,
    user: AuthUser,
    alcance: Metricas['alcance'],
  ): Promise<number> {
    let q: admin.firestore.Query = this.firebase.firestore.collection(col);
    if (alcance === 'entidad') q = q.where('orgId', '==', user.orgId);
    else if (alcance === 'individual') q = q.where('veterinarioId', '==', user.uid);
    const snap = await q.get();
    return snap.size;
  }
}
