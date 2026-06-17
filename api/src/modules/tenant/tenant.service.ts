import { BadRequestException, ConflictException, Injectable, Logger } from '@nestjs/common';
import * as admin from 'firebase-admin';
import { FirebaseService } from '../../common/firebase/firebase.service';
import { COLLECTIONS } from '../../common/firebase/collections';
import { Rol } from '../../common/auth/auth-user.interface';
import { NotificacionesService } from '../plataforma/notificaciones.service';

export interface OrganizacionInput {
  nombre: string;
  plan?: 'free' | 'pro' | 'enterprise';
  ciudad?: string;
}

export interface MiembroDoc {
  orgId: string;
  rol: Rol;
}

export interface PerfilVeterinarioDoc {
  uid: string;
  nombre: string;
  email: string | null;
  foto?: string | null;
  telefono?: string | null;
  whatsapp?: string | null;
  ciudad?: string | null;
  sede?: string | null;
  veterinaria?: string | null;
  matriculaProfesional?: string | null;
}

// Maneja el modelo multi-tenant: crear org, dar de alta miembros y -lo importante- setear
// los custom claims {orgId, rol}. Esos claims son los que despues leen el AuthGuard y las
// reglas de Firestore (request.auth.token.orgId) para aislar por clinica.
@Injectable()
export class TenantService {
  private readonly logger = new Logger(TenantService.name);

  constructor(
    private readonly firebase: FirebaseService,
    private readonly notificaciones: NotificacionesService,
  ) {}

  // Crea la org y deja al usuario que la crea como admin (onboarding self-service).
  // GUARDA: si el usuario YA pertenece a una org, NO creamos otra ni le pisamos los claims
  // (eso lo dejaria fuera de su org actual). Debe salir de la org previa primero.
  async crearOrganizacion(input: OrganizacionInput, ownerUid: string): Promise<{ orgId: string }> {
    const existente = await this.obtenerMiembro(ownerUid);
    if (existente) {
      throw new ConflictException(
        'Ya perteneces a una organizacion; no puedes crear otra sin salir de la actual.',
      );
    }
    const db = this.firebase.firestore;
    const orgRef = db.collection(COLLECTIONS.organizaciones).doc();
    await orgRef.set({
      nombre: input.nombre,
      plan: input.plan ?? 'free',
      ciudad: input.ciudad ?? null,
      creadoEn: admin.firestore.FieldValue.serverTimestamp(),
    });

    await this.asignarMiembro(orgRef.id, ownerUid, 'admin');
    this.logger.log(`Org ${orgRef.id} creada por ${ownerUid}`);
    return { orgId: orgRef.id };
  }

  // Alta de miembro = doc en /miembros/{uid} + custom claims. Idempotente: si ya existe,
  // actualiza el rol/org. OJO: los claims solo aplican cuando el cliente refresca el ID token
  // (getIdToken(true)); avisarle al front que fuerce el refresh tras un cambio de rol.
  async asignarMiembro(orgId: string, uid: string, rol: Rol): Promise<MiembroDoc> {
    if (rol !== 'admin' && rol !== 'vet') {
      throw new BadRequestException('Rol de miembro no permitido.');
    }
    const db = this.firebase.firestore;
    await db.collection(COLLECTIONS.miembros).doc(uid).set(
      {
        orgId,
        rol,
        creadoEn: admin.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true },
    );

    // merge con los claims existentes por si hubiera otros que no queremos pisar.
    const userRecord = await this.firebase.auth.getUser(uid);
    const prev = userRecord.customClaims ?? {};
    await this.firebase.auth.setCustomUserClaims(uid, { ...prev, orgId, rol });

    // notificacion de bienvenida al nuevo miembro (canal in-app, Fase 1).
    await this.notificaciones.crear({
      destinatarioUid: uid,
      orgId,
      tipo: 'bienvenida',
      titulo: 'Bienvenido a Vethos AI',
      cuerpo: 'Tu cuenta quedo activa en la entidad. Ya puedes registrar pacientes y consultas.',
    });

    this.logger.log(`Miembro ${uid} -> org ${orgId} como ${rol}`);
    return { orgId, rol };
  }

  // Lista los miembros de una organizacion (para el panel del Admin Entidad).
  async listarMiembros(orgId: string): Promise<Array<{ uid: string; rol: Rol; bloqueado: boolean }>> {
    const snap = await this.firebase.firestore
      .collection(COLLECTIONS.miembros)
      .where('orgId', '==', orgId)
      .get();
    return snap.docs.map((d) => {
      const data = (d.data() ?? {}) as Record<string, unknown>;
      return { uid: d.id, rol: data.rol as Rol, bloqueado: data.bloqueado === true };
    });
  }

  // Bloquea/desbloquea un miembro (cuenta). Deshabilita tambien el usuario en Firebase Auth.
  async setBloqueoMiembro(uid: string, bloqueado: boolean): Promise<{ uid: string; bloqueado: boolean }> {
    await this.firebase.firestore.collection(COLLECTIONS.miembros).doc(uid).set({ bloqueado }, { merge: true });
    try {
      await this.firebase.auth.updateUser(uid, { disabled: bloqueado });
    } catch {
      /* el usuario puede no existir en Auth (datos de prueba); seguimos */
    }
    return { uid, bloqueado };
  }

  async obtenerMiembro(uid: string): Promise<MiembroDoc | null> {
    const snap = await this.firebase.firestore.collection(COLLECTIONS.miembros).doc(uid).get();
    if (!snap.exists) return null;
    const d = (snap.data() ?? {}) as Record<string, unknown>;
    const orgId = typeof d.orgId === 'string' ? d.orgId : undefined;
    const rol = d.rol as Rol | undefined;
    if (!orgId || !rol) return null;
    return { orgId, rol };
  }

  async obtenerPerfilVeterinario(uid: string): Promise<PerfilVeterinarioDoc | null> {
    const snap = await this.firebase.firestore.collection(COLLECTIONS.veterinarios).doc(uid).get();
    if (!snap.exists) return null;
    return this.mapPerfilVeterinario(uid, snap.data() ?? {});
  }

  // Crea el doc veterinarios/{uid} server-side si falta (bootstrap tenant sin setDoc cliente).
  async asegurarPerfilVeterinario(
    uid: string,
    fallback: { nombre?: string; email?: string | null; foto?: string | null },
  ): Promise<PerfilVeterinarioDoc> {
    const existente = await this.obtenerPerfilVeterinario(uid);
    if (existente) return existente;

    let nombre = fallback.nombre ?? 'Veterinario';
    let email = fallback.email ?? null;
    let foto = fallback.foto ?? null;
    try {
      const authUser = await this.firebase.auth.getUser(uid);
      nombre = authUser.displayName ?? nombre;
      email = authUser.email ?? email;
      foto = authUser.photoURL ?? foto;
    } catch {
      /* datos de prueba sin registro Auth */
    }

    const payload: Record<string, unknown> = {
      uid,
      nombre,
      email,
      foto,
      creadoEn: admin.firestore.FieldValue.serverTimestamp(),
    };
    await this.firebase.firestore.collection(COLLECTIONS.veterinarios).doc(uid).set(payload);
    return this.mapPerfilVeterinario(uid, payload);
  }

  async actualizarPerfilVeterinario(
    uid: string,
    dto: Record<string, unknown>,
  ): Promise<PerfilVeterinarioDoc> {
    const payload = stripUndefinedFields(dto);
    await this.firebase.firestore.collection(COLLECTIONS.veterinarios).doc(uid).set(
      {
        ...payload,
        actualizadoEn: admin.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true },
    );
    const actualizado = await this.obtenerPerfilVeterinario(uid);
    if (!actualizado) {
      throw new ConflictException('No se pudo actualizar el perfil veterinario.');
    }
    return actualizado;
  }

  async obtenerNombreOrganizacion(orgId: string): Promise<string | null> {
    const snap = await this.firebase.firestore.collection(COLLECTIONS.organizaciones).doc(orgId).get();
    if (!snap.exists) return null;
    const nombre = snap.data()?.nombre;
    return typeof nombre === 'string' ? nombre : null;
  }

  private mapPerfilVeterinario(uid: string, data: Record<string, unknown>): PerfilVeterinarioDoc {
    return {
      uid,
      nombre: typeof data.nombre === 'string' ? data.nombre : 'Veterinario',
      email: typeof data.email === 'string' ? data.email : null,
      foto: typeof data.foto === 'string' ? data.foto : null,
      telefono: typeof data.telefono === 'string' ? data.telefono : null,
      whatsapp: typeof data.whatsapp === 'string' ? data.whatsapp : null,
      ciudad: typeof data.ciudad === 'string' ? data.ciudad : null,
      sede: typeof data.sede === 'string' ? data.sede : null,
      veterinaria: typeof data.veterinaria === 'string' ? data.veterinaria : null,
      matriculaProfesional:
        typeof data.matriculaProfesional === 'string' ? data.matriculaProfesional : null,
    };
  }
}

function stripUndefinedFields<T extends Record<string, unknown>>(value: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(value).filter(([, v]) => v !== undefined),
  ) as Partial<T>;
}
