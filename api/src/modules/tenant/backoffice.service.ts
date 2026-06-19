import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import * as admin from 'firebase-admin';
import { AuthUser, Rol, RolV2 } from '../../common/auth/auth-user.interface';
import { COLLECTIONS, periodoActual } from '../../common/firebase/collections';
import { FirebaseService } from '../../common/firebase/firebase.service';
import { AuditoriaService } from '../plataforma/auditoria.service';
import { NotificacionesService } from '../plataforma/notificaciones.service';
import { TenantService, EntidadDoc, MiembroDoc, VeterinariaDoc } from './tenant.service';
import {
  ActualizarEntidadBackofficeDto,
  ActualizarVeterinariaBackofficeDto,
  CrearVeterinariaBackofficeDto,
} from './dto/backoffice.dto';

export type BackofficeRol = 'superadmin' | 'admin_entidad' | 'admin_veterinaria' | 'veterinario';

export interface BackofficePermisos {
  rol: BackofficeRol;
  alcance: 'global' | 'entidad' | 'veterinaria' | 'individual';
  puedeEditarEntidad: boolean;
  puedeGestionarVeterinarias: boolean;
  puedeGestionarMiembros: boolean;
  puedeResolverSolicitudesTecnicas: boolean;
  puedeVerAuditoriaGlobal: boolean;
}

export interface BackofficeMiembro extends MiembroDoc {
  id: string;
  bloqueado: boolean;
  email?: string | null;
}

export interface BackofficeConsumo {
  id: string;
  periodo?: string;
  scopeId?: string;
  orgId?: string | null;
  entidadId?: string | null;
  veterinariaId?: string | null;
  veterinarioId?: string | null;
  usados: number;
  limite?: number | null;
  porcentaje?: number | null;
  bloqueado: boolean;
}

@Injectable()
export class BackofficeService {
  constructor(
    private readonly firebase: FirebaseService,
    private readonly tenant: TenantService,
    private readonly auditoria: AuditoriaService,
    private readonly notificaciones: NotificacionesService,
  ) {}

  permisos(user: AuthUser): BackofficePermisos {
    const rol = this.rolCanonico(user);
    return {
      rol,
      alcance:
        rol === 'superadmin'
          ? 'global'
          : rol === 'admin_entidad'
            ? 'entidad'
            : rol === 'admin_veterinaria'
              ? 'veterinaria'
              : 'individual',
      puedeEditarEntidad: rol === 'admin_entidad' || rol === 'superadmin',
      puedeGestionarVeterinarias: rol === 'admin_entidad' || rol === 'superadmin',
      puedeGestionarMiembros: rol === 'admin_entidad' || rol === 'admin_veterinaria' || rol === 'superadmin',
      puedeResolverSolicitudesTecnicas: rol === 'superadmin',
      puedeVerAuditoriaGlobal: rol === 'superadmin',
    };
  }

  async listarEntidades(user: AuthUser): Promise<EntidadDoc[]> {
    const rol = this.rolCanonico(user);
    if (rol === 'superadmin') {
      const snap = await this.firebase.firestore.collection(COLLECTIONS.entidades).get();
      return snap.docs.map((doc) => this.mapEntidad(doc)).filter(Boolean) as EntidadDoc[];
    }
    if (rol !== 'admin_entidad') throw new ForbiddenException('Tu rol no permite listar entidades.');
    const propia = await this.obtenerEntidadActual(user);
    return propia ? [propia] : [];
  }

  async obtenerEntidadActual(user: AuthUser): Promise<EntidadDoc | null> {
    this.assertAdminEntidad(user);
    if (user.entidadId) {
      const snap = await this.firebase.firestore.collection(COLLECTIONS.entidades).doc(user.entidadId).get();
      if (snap.exists) return this.mapEntidad(snap);
    }
    if (!user.orgId) return null;
    const snap = await this.firebase.firestore.collection(COLLECTIONS.organizaciones).doc(user.orgId).get();
    if (!snap.exists) return null;
    const data = snap.data() ?? {};
    return {
      id: snap.id,
      nombre: str(data.nombre) ?? 'Entidad',
      estado: data.estado === 'inactiva' ? 'inactiva' : 'activa',
      legacyOrgId: snap.id,
      planOwnerType: 'entidad',
      planOwnerId: user.entidadId ?? snap.id,
      createdAt: data.creadoEn,
      updatedAt: data.actualizadoEn,
    };
  }

  async actualizarEntidadActual(
    user: AuthUser,
    dto: ActualizarEntidadBackofficeDto,
  ): Promise<EntidadDoc | null> {
    this.assertAdminEntidad(user);
    const payload = stripUndefined({
      nombre: dto.nombre,
      ciudad: dto.ciudad,
      estado: dto.estado,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      actualizadoEn: admin.firestore.FieldValue.serverTimestamp(),
    });
    if (Object.keys(payload).length === 0) return this.obtenerEntidadActual(user);

    const id = user.entidadId ?? user.orgId;
    if (!id) throw new ForbiddenException('No hay entidad asociada a tu cuenta.');
    const collection = user.entidadId ? COLLECTIONS.entidades : COLLECTIONS.organizaciones;
    await this.firebase.firestore.collection(collection).doc(id).set(payload, { merge: true });
    await this.auditoria.registrar({
      accion: 'organizacion.editar',
      actorUid: user.uid,
      orgId: user.orgId ?? id,
      recurso: id,
      meta: { collection },
    });
    return this.obtenerEntidadActual(user);
  }

  async listarVeterinarias(user: AuthUser): Promise<VeterinariaDoc[]> {
    const rol = this.rolCanonico(user);
    const snap = await this.firebase.firestore.collection(COLLECTIONS.veterinarias).get();
    const items = snap.docs.map((doc) => this.mapVeterinaria(doc)).filter(Boolean) as VeterinariaDoc[];
    if (rol === 'superadmin') return items;
    if (rol === 'admin_entidad') {
      return items.filter(
        (v) =>
          (user.entidadId && v.entidadId === user.entidadId) ||
          (user.orgId && (v.orgId === user.orgId || v.legacyOrgId === user.orgId)),
      );
    }
    if (rol === 'admin_veterinaria') {
      return items.filter((v) => this.veterinariaMatchesUser(v, user));
    }
    throw new ForbiddenException('Tu rol no permite listar veterinarias.');
  }

  async obtenerVeterinariaActual(user: AuthUser): Promise<VeterinariaDoc | null> {
    this.assertAdminVeterinaria(user);
    const veterinariaId = user.veterinariaId ?? user.accountId;
    if (!veterinariaId) throw new ForbiddenException('Admin Veterinaria requiere veterinariaId.');
    const doc = await this.tenant.obtenerVeterinaria(veterinariaId);
    if (!doc) return null;
    this.assertPuedeOperarVeterinaria(user, doc);
    return doc;
  }

  async crearVeterinaria(user: AuthUser, dto: CrearVeterinariaBackofficeDto): Promise<VeterinariaDoc> {
    const rol = this.rolCanonico(user);
    if (rol !== 'admin_entidad' && rol !== 'superadmin') {
      throw new ForbiddenException('Tu rol no permite crear veterinarias.');
    }
    const entidadId = user.entidadId ?? user.orgId ?? undefined;
    if (rol === 'admin_entidad' && !entidadId) {
      throw new ForbiddenException('Admin Entidad requiere entidadId/orgId.');
    }
    const vet = await this.tenant.upsertVeterinaria({
      veterinariaId: dto.veterinariaId,
      nombre: dto.nombre,
      entidadId: entidadId ?? null,
      orgId: user.orgId ?? null,
      legacyOrgId: user.orgId ?? null,
      planOwnerType: dto.planOwnerType ?? 'entidad',
      planOwnerId: dto.planOwnerType === 'veterinaria' ? dto.veterinariaId : entidadId,
      estado: 'activa',
    });
    await this.auditoria.registrar({
      accion: 'veterinaria.crear',
      actorUid: user.uid,
      orgId: user.orgId ?? entidadId ?? null,
      recurso: vet.id,
      meta: { entidadId: vet.entidadId ?? null },
    });
    return vet;
  }

  async actualizarVeterinaria(
    user: AuthUser,
    id: string,
    dto: ActualizarVeterinariaBackofficeDto,
  ): Promise<VeterinariaDoc> {
    const actual = await this.tenant.obtenerVeterinaria(id);
    if (!actual) throw new NotFoundException('Veterinaria no encontrada.');
    this.assertPuedeOperarVeterinaria(user, actual);
    const payload = stripUndefined({
      nombre: dto.nombre,
      estado: dto.estado,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    if (Object.keys(payload).length > 0) {
      await this.firebase.firestore.collection(COLLECTIONS.veterinarias).doc(id).set(payload, { merge: true });
      await this.auditoria.registrar({
        accion: 'veterinaria.editar',
        actorUid: user.uid,
        orgId: actual.orgId ?? user.orgId ?? null,
        recurso: id,
        meta: { entidadId: actual.entidadId ?? null },
      });
    }
    const updated = await this.tenant.obtenerVeterinaria(id);
    if (!updated) throw new NotFoundException('Veterinaria no encontrada.');
    return updated;
  }

  async listarMiembros(user: AuthUser): Promise<BackofficeMiembro[]> {
    const rol = this.rolCanonico(user);
    if (rol === 'veterinario') throw new ForbiddenException('Veterinario no accede al backoffice admin.');
    const snap = await this.firebase.firestore.collection(COLLECTIONS.miembros).get();
    return snap.docs
      .map((doc) => this.mapMiembro(doc))
      .filter((m): m is BackofficeMiembro => m !== null)
      .filter((m) => this.miembroVisiblePara(user, m));
  }

  async listarVeterinarios(user: AuthUser): Promise<BackofficeMiembro[]> {
    return (await this.listarMiembros(user)).filter((m) => m.role === 'veterinario' || m.rol === 'vet');
  }

  async setBloqueoMiembro(
    user: AuthUser,
    memberId: string,
    bloqueado: boolean,
  ): Promise<{ id: string; uid: string; bloqueado: boolean }> {
    const snap = await this.firebase.firestore.collection(COLLECTIONS.miembros).doc(memberId).get();
    if (!snap.exists) throw new NotFoundException('Miembro no encontrado.');
    const miembro = this.mapMiembro(snap);
    if (!miembro || !this.miembroVisiblePara(user, miembro)) {
      throw new ForbiddenException('No puedes modificar miembros fuera de tu scope.');
    }
    const uid = miembro.uid ?? memberId;
    await this.firebase.firestore.collection(COLLECTIONS.miembros).doc(memberId).set(
      {
        bloqueado,
        estado: bloqueado ? 'bloqueado' : 'activo',
        actualizadoEn: admin.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true },
    );
    try {
      await this.firebase.auth.updateUser(uid, { disabled: bloqueado });
    } catch {
      /* tests/local pueden no tener Auth real */
    }
    await this.auditoria.registrar({
      accion: bloqueado ? 'miembro.desactivar' : 'miembro.activar',
      actorUid: user.uid,
      orgId: miembro.orgId ?? user.orgId ?? null,
      recurso: memberId,
      meta: { uid, role: miembro.role ?? miembro.rol },
    });
    await this.notificaciones.crear({
      destinatarioUid: uid,
      orgId: miembro.orgId ?? user.orgId ?? null,
      tipo: bloqueado ? 'miembro_desactivado' : 'miembro_activado',
      titulo: bloqueado ? 'Cuenta desactivada' : 'Cuenta activada',
      cuerpo: bloqueado
        ? 'Tu acceso fue desactivado por un administrador.'
        : 'Tu acceso fue reactivado por un administrador.',
      resourceType: 'miembro',
      resourceId: memberId,
      resourcePath: `${COLLECTIONS.miembros}/${memberId}`,
      dedupeKey: `miembro_estado:${memberId}:${bloqueado ? 'off' : 'on'}`,
    });
    return { id: memberId, uid, bloqueado };
  }

  async listarConsumos(user: AuthUser): Promise<BackofficeConsumo[]> {
    const rol = this.rolCanonico(user);
    if (rol === 'veterinario') throw new ForbiddenException('Veterinario no accede al consumo consolidado.');
    const snap = await this.firebase.firestore.collection(COLLECTIONS.consumos).get();
    return snap.docs
      .map((doc) => {
        const data = doc.data() as Record<string, unknown>;
        const limite = num(data.limite);
        const usados = num(data.usados) ?? 0;
        return stripUndefined({
          id: doc.id,
          periodo: str(data.periodo) ?? periodoActual(),
          scopeId: str(data.scopeId),
          orgId: str(data.orgId) ?? null,
          entidadId: str(data.entidadId) ?? null,
          veterinariaId: str(data.veterinariaId) ?? null,
          veterinarioId: str(data.veterinarioId) ?? null,
          usados,
          limite: limite ?? null,
          porcentaje: limite && limite > 0 ? Math.round((usados / limite) * 100) : null,
          bloqueado: data.bloqueado === true || Boolean(limite && usados >= limite),
        }) as BackofficeConsumo;
      })
      .filter((c) => this.consumoVisiblePara(user, c));
  }

  async listarSuscripciones(user: AuthUser): Promise<Record<string, unknown>[]> {
    const rol = this.rolCanonico(user);
    if (rol === 'veterinario') throw new ForbiddenException('Veterinario no accede a suscripciones consolidadas.');
    const snap = await this.firebase.firestore.collection(COLLECTIONS.suscripciones).get();
    return snap.docs
      .map((doc) => ({ id: doc.id, ...(doc.data() as Record<string, unknown>) }))
      .filter((s) => this.suscripcionVisiblePara(user, s));
  }

  async listarAuditoria(user: AuthUser): Promise<Record<string, unknown>[]> {
    if (this.rolCanonico(user) !== 'superadmin') {
      throw new ForbiddenException('Solo Super Admin puede ver auditoria global.');
    }
    return this.auditoria.listar(user);
  }

  private assertAdminEntidad(user: AuthUser): void {
    const rol = this.rolCanonico(user);
    if (rol !== 'admin_entidad' && rol !== 'superadmin') {
      throw new ForbiddenException('Tu rol no permite gestionar entidad.');
    }
  }

  private assertAdminVeterinaria(user: AuthUser): void {
    const rol = this.rolCanonico(user);
    if (rol !== 'admin_veterinaria' && rol !== 'superadmin') {
      throw new ForbiddenException('Tu rol no permite gestionar veterinaria.');
    }
  }

  private assertPuedeOperarVeterinaria(user: AuthUser, vet: VeterinariaDoc): void {
    const rol = this.rolCanonico(user);
    if (rol === 'superadmin') return;
    if (rol === 'admin_entidad') {
      if (
        (user.entidadId && vet.entidadId === user.entidadId) ||
        (user.orgId && (vet.orgId === user.orgId || vet.legacyOrgId === user.orgId))
      ) {
        return;
      }
    }
    if (rol === 'admin_veterinaria' && this.veterinariaMatchesUser(vet, user)) return;
    throw new ForbiddenException('No puedes operar veterinarias fuera de tu scope.');
  }

  private veterinariaMatchesUser(vet: VeterinariaDoc, user: AuthUser): boolean {
    return Boolean(
      (user.veterinariaId && vet.id === user.veterinariaId) ||
        (user.accountId && vet.accountId === user.accountId),
    );
  }

  private miembroVisiblePara(user: AuthUser, miembro: BackofficeMiembro): boolean {
    const rol = this.rolCanonico(user);
    if (rol === 'superadmin') return true;
    if (rol === 'admin_entidad') {
      return Boolean(
        (user.entidadId && miembro.entidadId === user.entidadId) ||
          (user.orgId && miembro.orgId === user.orgId),
      );
    }
    if (rol === 'admin_veterinaria') {
      return Boolean(
        (user.veterinariaId && miembro.veterinariaId === user.veterinariaId) ||
          (user.accountId && miembro.accountId === user.accountId),
      );
    }
    return false;
  }

  private consumoVisiblePara(user: AuthUser, consumo: BackofficeConsumo): boolean {
    const rol = this.rolCanonico(user);
    if (rol === 'superadmin') return true;
    if (rol === 'admin_entidad') {
      return Boolean(
        (user.entidadId && (consumo.entidadId === user.entidadId || consumo.scopeId === user.entidadId)) ||
          (user.orgId && consumo.orgId === user.orgId),
      );
    }
    if (rol === 'admin_veterinaria') {
      return Boolean(
        (user.veterinariaId &&
          (consumo.veterinariaId === user.veterinariaId || consumo.scopeId === user.veterinariaId)) ||
          (user.accountId && consumo.scopeId === user.accountId) ||
          (user.orgId && consumo.orgId === user.orgId),
      );
    }
    return false;
  }

  private suscripcionVisiblePara(user: AuthUser, sub: Record<string, unknown>): boolean {
    const rol = this.rolCanonico(user);
    if (rol === 'superadmin') return true;
    if (rol === 'admin_entidad') {
      return Boolean(
        (user.entidadId && (sub.entidadId === user.entidadId || sub.planOwnerId === user.entidadId)) ||
          (user.orgId && sub.orgId === user.orgId),
      );
    }
    if (rol === 'admin_veterinaria') {
      return Boolean(
        (user.veterinariaId &&
          (sub.veterinariaId === user.veterinariaId || sub.planOwnerId === user.veterinariaId)) ||
          (user.accountId && sub.planOwnerId === user.accountId) ||
          (user.orgId && sub.orgId === user.orgId),
      );
    }
    return false;
  }

  private rolCanonico(user: AuthUser): BackofficeRol {
    const role = user.role ?? this.roleDesdeLegacy(user.rol);
    if (role === 'superadmin' || role === 'admin_entidad' || role === 'admin_veterinaria') return role;
    return 'veterinario';
  }

  private roleDesdeLegacy(rol?: Rol): RolV2 | 'veterinario' {
    if (rol === 'superadmin') return 'superadmin';
    if (rol === 'admin') return 'admin_entidad';
    return 'veterinario';
  }

  private mapEntidad(doc: admin.firestore.QueryDocumentSnapshot | admin.firestore.DocumentSnapshot): EntidadDoc | null {
    const data = doc.data() as Record<string, unknown> | undefined;
    if (!data) return null;
    return {
      id: doc.id,
      nombre: str(data.nombre) ?? 'Entidad',
      estado: data.estado === 'inactiva' ? 'inactiva' : 'activa',
      legacyOrgId: str(data.legacyOrgId) ?? null,
      planOwnerType: 'entidad',
      planOwnerId: str(data.planOwnerId) ?? doc.id,
      createdAt: data.createdAt ?? data.creadoEn,
      updatedAt: data.updatedAt ?? data.actualizadoEn,
    };
  }

  private mapVeterinaria(
    doc: admin.firestore.QueryDocumentSnapshot | admin.firestore.DocumentSnapshot,
  ): VeterinariaDoc | null {
    const data = doc.data() as Record<string, unknown> | undefined;
    if (!data) return null;
    return {
      id: doc.id,
      nombre: str(data.nombre) ?? 'Veterinaria',
      orgId: str(data.orgId) ?? str(data.legacyOrgId) ?? null,
      legacyOrgId: str(data.legacyOrgId) ?? str(data.orgId) ?? null,
      entidadId: str(data.entidadId) ?? null,
      planOwnerType: data.planOwnerType === 'entidad' ? 'entidad' : 'veterinaria',
      planOwnerId: str(data.planOwnerId) ?? doc.id,
      accountType: 'veterinaria',
      accountId: str(data.accountId) ?? doc.id,
      estado: data.estado === 'inactiva' ? 'inactiva' : 'activa',
      createdAt: data.createdAt,
      updatedAt: data.updatedAt,
    };
  }

  private mapMiembro(
    doc: admin.firestore.QueryDocumentSnapshot | admin.firestore.DocumentSnapshot,
  ): BackofficeMiembro | null {
    const data = doc.data() as Record<string, unknown> | undefined;
    if (!data) return null;
    const rol = parseRol(data.rol);
    if (!rol) return null;
    return stripUndefined({
      id: doc.id,
      uid: str(data.uid) ?? doc.id,
      email: str(data.email) ?? null,
      orgId: str(data.orgId),
      rol,
      role: parseRolV2(data.role),
      accountType: parseAccountType(data.accountType),
      accountId: str(data.accountId),
      entidadId: str(data.entidadId),
      veterinariaId: str(data.veterinariaId),
      membershipId: str(data.membershipId) ?? doc.id,
      planOwnerType: parsePlanOwnerType(data.planOwnerType),
      planOwnerId: str(data.planOwnerId),
      vinculoTipo: parseVinculoTipo(data.vinculoTipo),
      estado: parseEstadoMembership(data.estado),
      bloqueado: data.bloqueado === true || data.estado === 'bloqueado',
    }) as BackofficeMiembro;
  }
}

function stripUndefined<T extends Record<string, unknown>>(value: T): Partial<T> {
  return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined)) as Partial<T>;
}

function str(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim().length > 0 ? value : undefined;
}

function num(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function parseRol(value: unknown): Rol | undefined {
  return value === 'superadmin' || value === 'admin' || value === 'vet' || value === 'asistente'
    ? value
    : undefined;
}

function parseRolV2(value: unknown): RolV2 | undefined {
  return value === 'superadmin' ||
    value === 'admin_entidad' ||
    value === 'admin_veterinaria' ||
    value === 'veterinario'
    ? value
    : undefined;
}

function parseAccountType(value: unknown): BackofficeMiembro['accountType'] {
  return value === 'vet_individual' || value === 'veterinaria' || value === 'entidad'
    ? value
    : undefined;
}

function parsePlanOwnerType(value: unknown): BackofficeMiembro['planOwnerType'] {
  return value === 'vet' || value === 'veterinaria' || value === 'entidad' ? value : undefined;
}

function parseVinculoTipo(value: unknown): BackofficeMiembro['vinculoTipo'] {
  return value === 'staff' || value === 'freelance' || value === 'owner' ? value : undefined;
}

function parseEstadoMembership(value: unknown): BackofficeMiembro['estado'] {
  return value === 'activo' || value === 'inactivo' || value === 'bloqueado' ? value : undefined;
}
