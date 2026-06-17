import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'crypto';
import * as admin from 'firebase-admin';
import { FirebaseService } from '../../common/firebase/firebase.service';
import { COLLECTIONS } from '../../common/firebase/collections';
import { TenantService } from './tenant.service';
import { SuscripcionesService } from '../saas/suscripciones.service';
import { NotificacionesService } from '../plataforma/notificaciones.service';
import { AuditoriaService } from '../plataforma/auditoria.service';
import {
  AccountTypeV2,
  AuthUser,
  PlanOwnerTypeV2,
  Rol,
  RolV2,
  VinculoTipoV2,
} from '../../common/auth/auth-user.interface';

type RolLegacyInvitable = Exclude<Rol, 'superadmin' | 'asistente'>;
type RolInvitacionV2 = Exclude<RolV2, 'superadmin'>;

interface PayloadInvitacion {
  id: string;
  orgId: string;
  email: string;
  rol: Rol;
  exp: number;
}

interface InvitacionDoc {
  orgId: string;
  email: string;
  rol: Rol;
  role?: RolInvitacionV2;
  accountType?: AccountTypeV2;
  accountId?: string;
  entidadId?: string;
  veterinariaId?: string;
  planOwnerType?: PlanOwnerTypeV2;
  planOwnerId?: string;
  vinculoTipo?: VinculoTipoV2;
  exp: number;
  creadoPor: string;
  usadaEn?: admin.firestore.Timestamp;
  usadaPor?: string;
  revocadaEn?: admin.firestore.Timestamp;
  revocadaPor?: string;
}

interface AceptarInvitacionClienteNoConfiable {
  role?: unknown;
  rol?: unknown;
  accountId?: unknown;
  entidadId?: unknown;
  veterinariaId?: unknown;
  planOwnerId?: unknown;
}

interface InvitacionAceptada {
  orgId: string;
  rol: Rol;
  role?: RolInvitacionV2;
  accountType?: AccountTypeV2;
  accountId?: string;
  entidadId?: string;
  veterinariaId?: string;
  planOwnerType?: PlanOwnerTypeV2;
  planOwnerId?: string;
  vinculoTipo?: VinculoTipoV2;
}

export interface CrearInvitacionV2Input {
  email: string;
  role: RolInvitacionV2;
  orgId?: string;
  entidadId?: string;
  veterinariaId?: string;
  accountId?: string;
  accountType?: AccountTypeV2;
  planOwnerType?: PlanOwnerTypeV2;
  planOwnerId?: string;
  vinculoTipo?: VinculoTipoV2;
}

// Invitaciones persistidas, one-time-use, expirables y revocables. El token es opaco
// (id + firma HMAC); el estado vive en Firestore para evitar reutilizacion.
@Injectable()
export class InvitacionesService {
  constructor(
    private readonly firebase: FirebaseService,
    private readonly tenant: TenantService,
    private readonly subs: SuscripcionesService,
    private readonly notificaciones: NotificacionesService,
    private readonly auditoria: AuditoriaService,
  ) {}

  private get secret(): string {
    return process.env.INVITE_SECRET ?? 'vetia-dev-invite-secret-cambiar-en-prod';
  }

  private get ttlMs(): number {
    return Number(process.env.INVITE_TTL_HORAS ?? 48) * 60 * 60 * 1000;
  }

  private firmar(payloadB64: string): string {
    return createHmac('sha256', this.secret).update(payloadB64).digest('base64url');
  }

  private empaquetarToken(payload: PayloadInvitacion): string {
    const b64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
    return `${b64}.${this.firmar(b64)}`;
  }

  private parsearToken(token: string): PayloadInvitacion {
    const [b64, firma] = token.split('.');
    if (!b64 || !firma) throw new BadRequestException('Invitacion mal formada.');
    const esperada = this.firmar(b64);
    const a = Buffer.from(firma);
    const b = Buffer.from(esperada);
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      throw new ForbiddenException('Invitacion con firma invalida.');
    }
    return JSON.parse(Buffer.from(b64, 'base64url').toString('utf8')) as PayloadInvitacion;
  }

  private normalizarEmail(email: string): string {
    return email.trim().toLowerCase();
  }

  async crear(
    orgId: string,
    email: string,
    rol: Rol,
    invitador: AuthUser,
  ): Promise<{ token: string; expiraEn: string; invitacionId: string }> {
    this.assertRolLegacyInvitable(rol);
    if (invitador.orgId !== orgId && invitador.rol !== 'superadmin') {
      throw new ForbiddenException('Solo puedes invitar a tu propia organizacion.');
    }
    const disponibles = await this.subs.asientosDisponibles({ ...invitador, orgId } as AuthUser);
    if (disponibles.libres <= 0) {
      throw new BadRequestException('No hay asientos disponibles en el plan de la entidad.');
    }

    const exp = Date.now() + this.ttlMs;
    const emailNorm = this.normalizarEmail(email);
    const ref = this.firebase.firestore.collection(COLLECTIONS.invitaciones).doc();
    const doc: InvitacionDoc = {
      orgId,
      email: emailNorm,
      rol,
      exp,
      creadoPor: invitador.uid,
    };
    await ref.set({
      ...doc,
      creadoEn: admin.firestore.FieldValue.serverTimestamp(),
    });

    const token = this.empaquetarToken({ id: ref.id, orgId, email: emailNorm, rol, exp });
    await this.auditoria.registrar({
      accion: 'invitacion.crear',
      actorUid: invitador.uid,
      orgId,
      recurso: ref.id,
      meta: { email: emailNorm, rol },
    });
    return { token, expiraEn: new Date(exp).toISOString(), invitacionId: ref.id };
  }

  async crearV2(
    input: CrearInvitacionV2Input,
    invitador: AuthUser,
  ): Promise<{ token: string; expiraEn: string; invitacionId: string }> {
    const scope = this.scopeInvitacionV2(input, invitador);
    const disponibles = await this.subs.asientosDisponibles({ ...invitador, orgId: scope.orgId } as AuthUser);
    if (disponibles.libres <= 0) {
      throw new BadRequestException('No hay asientos disponibles en el plan de la cuenta.');
    }

    const exp = Date.now() + this.ttlMs;
    const emailNorm = this.normalizarEmail(input.email);
    const ref = this.firebase.firestore.collection(COLLECTIONS.invitaciones).doc();
    const doc: InvitacionDoc = {
      orgId: scope.orgId,
      email: emailNorm,
      rol: scope.rol,
      role: scope.role,
      accountType: scope.accountType,
      accountId: scope.accountId,
      entidadId: scope.entidadId,
      veterinariaId: scope.veterinariaId,
      planOwnerType: scope.planOwnerType,
      planOwnerId: scope.planOwnerId,
      vinculoTipo: scope.vinculoTipo,
      exp,
      creadoPor: invitador.uid,
    };
    await ref.set({
      ...doc,
      creadoEn: admin.firestore.FieldValue.serverTimestamp(),
    });

    const token = this.empaquetarToken({
      id: ref.id,
      orgId: doc.orgId,
      email: emailNorm,
      rol: doc.rol,
      exp,
    });
    await this.auditoria.registrar({
      accion: 'invitacion.crear',
      actorUid: invitador.uid,
      orgId: doc.orgId,
      recurso: ref.id,
      meta: { email: emailNorm, rol: doc.rol, role: doc.role, veterinariaId: doc.veterinariaId },
    });
    return { token, expiraEn: new Date(exp).toISOString(), invitacionId: ref.id };
  }

  async revocar(token: string, invitador: AuthUser): Promise<{ revocada: true }> {
    const payload = this.parsearToken(token);
    const ref = this.firebase.firestore.collection(COLLECTIONS.invitaciones).doc(payload.id);
    const snap = await ref.get();
    if (!snap.exists) throw new NotFoundException('Invitacion no encontrada.');
    const data = snap.data() as InvitacionDoc;
    if (invitador.orgId !== data.orgId && invitador.rol !== 'superadmin') {
      throw new ForbiddenException('Solo puedes revocar invitaciones de tu organizacion.');
    }
    if (data.usadaEn) {
      throw new BadRequestException('La invitacion ya fue utilizada.');
    }
    if (data.revocadaEn) {
      return { revocada: true };
    }
    await ref.set(
      { revocadaEn: admin.firestore.FieldValue.serverTimestamp(), revocadaPor: invitador.uid },
      { merge: true },
    );
    await this.auditoria.registrar({
      accion: 'invitacion.revocar',
      actorUid: invitador.uid,
      orgId: data.orgId,
      recurso: payload.id,
    });
    return { revocada: true };
  }

  verificar(token: string): PayloadInvitacion {
    const payload = this.parsearToken(token);
    if (Date.now() > payload.exp) {
      throw new ForbiddenException('La invitacion expiro.');
    }
    return payload;
  }

  async aceptar(
    token: string,
    user: AuthUser,
    _cliente?: AceptarInvitacionClienteNoConfiable,
  ): Promise<InvitacionAceptada> {
    const payload = this.verificar(token);
    const emailUsuario = user.email ? this.normalizarEmail(user.email) : null;
    if (!emailUsuario || emailUsuario !== payload.email) {
      throw new ForbiddenException('El email de tu cuenta no coincide con la invitacion.');
    }

    const ref = this.firebase.firestore.collection(COLLECTIONS.invitaciones).doc(payload.id);
    const invitacion = await this.firebase.firestore.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists) throw new ForbiddenException('Invitacion no encontrada.');
      const data = snap.data() as InvitacionDoc;
      const rol = this.validarRolLegacyPersistido(data.rol);
      const role = this.validarRoleV2Persistido((data as { role?: unknown }).role);
      if (data.orgId !== payload.orgId || data.email !== payload.email || rol !== payload.rol) {
        throw new ForbiddenException('Invitacion manipulada.');
      }
      if (data.revocadaEn) {
        throw new ForbiddenException('La invitacion fue revocada.');
      }
      if (data.usadaEn) {
        throw new BadRequestException('La invitacion ya fue utilizada.');
      }
      if (Date.now() > data.exp) {
        throw new ForbiddenException('La invitacion expiro.');
      }
      const trusted: InvitacionAceptada = {
        orgId: data.orgId,
        rol,
        role,
        accountType: data.accountType,
        accountId: data.accountId,
        entidadId: data.entidadId,
        veterinariaId: data.veterinariaId,
        planOwnerType: data.planOwnerType,
        planOwnerId: data.planOwnerId,
        vinculoTipo: data.vinculoTipo,
      };
      tx.set(
        ref,
        {
          usadaEn: admin.firestore.FieldValue.serverTimestamp(),
          usadaPor: user.uid,
        },
        { merge: true },
      );
      return trusted;
    });

    const miembro = invitacion.role
      ? await this.tenant.asignarMiembroV2({
          uid: user.uid,
          email: user.email ?? null,
          orgId: invitacion.orgId,
          rol: invitacion.rol === 'admin' ? 'admin' : 'vet',
          role: invitacion.role,
          accountType: invitacion.accountType ?? 'veterinaria',
          accountId: invitacion.accountId ?? invitacion.veterinariaId ?? invitacion.orgId,
          entidadId: invitacion.entidadId,
          veterinariaId: invitacion.veterinariaId,
          planOwnerType: invitacion.planOwnerType ?? 'entidad',
          planOwnerId: invitacion.planOwnerId ?? invitacion.entidadId ?? invitacion.orgId,
          vinculoTipo: invitacion.vinculoTipo,
        })
      : await this.tenant.asignarMiembro(invitacion.orgId, user.uid, invitacion.rol);
    await this.auditoria.registrar({
      accion: 'invitacion.aceptar',
      actorUid: user.uid,
      orgId: invitacion.orgId,
      recurso: payload.id,
    });
    await this.notificaciones.notificarAdminsEntidad(
      invitacion.orgId,
      'invitacion_aceptada',
      'Nuevo veterinario activo',
      `${user.email ?? user.uid} acepto la invitacion y se unio a la entidad.`,
    );
    return {
      ...invitacion,
      orgId: miembro.orgId,
      rol: miembro.rol,
    };
  }

  private assertRolLegacyInvitable(rol: Rol): asserts rol is RolLegacyInvitable {
    if (rol !== 'admin' && rol !== 'vet') {
      throw new BadRequestException('Rol de invitacion no permitido.');
    }
  }

  private validarRolLegacyPersistido(rol: unknown): RolLegacyInvitable {
    if (rol === 'admin' || rol === 'vet') return rol;
    throw new ForbiddenException('Invitacion con rol no permitido.');
  }

  private validarRoleV2Persistido(role: unknown): RolInvitacionV2 | undefined {
    if (role === undefined) return undefined;
    if (role === 'admin_entidad' || role === 'admin_veterinaria' || role === 'veterinario') {
      return role;
    }
    throw new ForbiddenException('Invitacion con rol V2 no permitido.');
  }

  private scopeInvitacionV2(
    input: CrearInvitacionV2Input,
    invitador: AuthUser,
  ): InvitacionAceptada {
    if (!input.role || input.role === 'admin_entidad') {
      throw new BadRequestException('Este flujo solo vincula usuarios al scope de una veterinaria.');
    }

    if (invitador.role === 'admin_veterinaria') {
      if (!invitador.veterinariaId || !invitador.accountId) {
        throw new ForbiddenException('El admin veterinaria no tiene scope de veterinaria.');
      }
      if (input.role !== 'veterinario') {
        throw new ForbiddenException('Admin Veterinaria solo puede invitar veterinarios.');
      }
      return {
        orgId: invitador.orgId ?? input.orgId ?? invitador.veterinariaId,
        rol: 'vet',
        role: 'veterinario',
        accountType: 'veterinaria',
        accountId: invitador.accountId,
        entidadId: invitador.entidadId,
        veterinariaId: invitador.veterinariaId,
        planOwnerType: invitador.planOwnerType ?? 'veterinaria',
        planOwnerId: invitador.planOwnerId ?? invitador.veterinariaId,
        vinculoTipo: input.vinculoTipo ?? 'staff',
      };
    }

    if (invitador.role === 'admin_entidad' || invitador.rol === 'superadmin') {
      if (!input.veterinariaId || !input.accountId) {
        throw new BadRequestException('veterinariaId/accountId requeridos para invitacion V2.');
      }
      return {
        orgId: input.orgId ?? invitador.orgId ?? input.entidadId ?? input.veterinariaId,
        rol: input.role === 'admin_veterinaria' ? 'admin' : 'vet',
        role: input.role,
        accountType: input.accountType ?? 'veterinaria',
        accountId: input.accountId,
        entidadId: input.entidadId,
        veterinariaId: input.veterinariaId,
        planOwnerType: input.planOwnerType ?? 'veterinaria',
        planOwnerId: input.planOwnerId ?? input.veterinariaId,
        vinculoTipo: input.vinculoTipo ?? (input.role === 'admin_veterinaria' ? 'owner' : 'staff'),
      };
    }

    throw new ForbiddenException('No tienes permiso para crear invitaciones V2.');
  }
}
