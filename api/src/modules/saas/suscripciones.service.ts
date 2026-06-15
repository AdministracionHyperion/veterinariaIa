import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import * as admin from 'firebase-admin';
import { FirebaseService } from '../../common/firebase/firebase.service';
import { COLLECTIONS } from '../../common/firebase/collections';
import { AuthUser } from '../../common/auth/auth-user.interface';
import { SuscripcionDoc, LIMITE_TRIAL_DEFECTO } from './plan.types';
import { EstadoSuscripcion, puedeTransicionarSuscripcion } from './suscripcion.state';

@Injectable()
export class SuscripcionesService {
  constructor(private readonly firebase: FirebaseService) {}

  private get col(): admin.firestore.CollectionReference {
    return this.firebase.firestore.collection(COLLECTIONS.suscripciones);
  }

  // Scope de la suscripcion: entidad (orgId) o vet independiente.
  private scopeQuery(user: AuthUser): admin.firestore.Query {
    return user.orgId
      ? this.col.where('orgId', '==', user.orgId)
      : this.col.where('veterinarioId', '==', user.uid);
  }

  async obtenerDeUsuario(user: AuthUser): Promise<SuscripcionDoc | null> {
    const snap = await this.scopeQuery(user).limit(1).get();
    if (snap.empty) return null;
    const d = snap.docs[0];
    return { id: d.id, ...(d.data() as Omit<SuscripcionDoc, 'id'>) };
  }

  // Limite de historias IA/mes del usuario. Entidad y vet independiente resuelven igual:
  // su suscripcion -> limiteHistoriasMes. Sin suscripcion -> limite de trial por defecto.
  async limiteHistoriasMes(user: AuthUser): Promise<number> {
    const sub = await this.obtenerDeUsuario(user);
    return sub?.limiteHistoriasMes ?? LIMITE_TRIAL_DEFECTO;
  }

  async cambiarEstado(id: string, nuevo: EstadoSuscripcion): Promise<SuscripcionDoc> {
    const ref = this.col.doc(id);
    const snap = await ref.get();
    if (!snap.exists) throw new NotFoundException(`Suscripcion ${id} no existe.`);
    const actual = (snap.data() ?? {}) as SuscripcionDoc;
    if (actual.estado !== nuevo && !puedeTransicionarSuscripcion(actual.estado, nuevo)) {
      throw new BadRequestException(`Transicion de suscripcion invalida: ${actual.estado} -> ${nuevo}.`);
    }
    await ref.set({ estado: nuevo }, { merge: true });
    return { ...actual, id, estado: nuevo };
  }

  // Asientos: un alta de miembro no puede exceder asientosMax del plan de la entidad.
  // Para vet independiente no aplica herencia de asientos (asientosMax efectivo = 1).
  async asientosDisponibles(user: AuthUser): Promise<{ usados: number; max: number; libres: number }> {
    const sub = await this.obtenerDeUsuario(user);
    const max = user.orgId ? (sub?.asientosMax ?? 1) : 1;
    let usados = 0;
    if (user.orgId) {
      const snap = await this.firebase.firestore
        .collection(COLLECTIONS.miembros)
        .where('orgId', '==', user.orgId)
        .get();
      usados = snap.size;
    } else {
      usados = 1;
    }
    return { usados, max, libres: Math.max(0, max - usados) };
  }

  async puedeAgregarMiembro(user: AuthUser): Promise<boolean> {
    if (!user.orgId) return false; // sin herencia de asientos para independiente
    return (await this.asientosDisponibles(user)).libres > 0;
  }
}
