import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'crypto';
import { TenantService } from './tenant.service';
import { SuscripcionesService } from '../saas/suscripciones.service';
import { NotificacionesService } from '../plataforma/notificaciones.service';
import { AuthUser, Rol } from '../../common/auth/auth-user.interface';

interface PayloadInvitacion {
  orgId: string;
  email: string;
  rol: Rol;
  exp: number; // epoch ms
}

// Invitacion por enlace unico con expiracion (PDF 07.A). El token es autocontenido y
// firmado con HMAC (no requiere guardar estado): base64url(payload).firma. Al aceptar se
// valida firma + expiracion, se respeta el limite de asientos y se crea el miembro+claims.
@Injectable()
export class InvitacionesService {
  constructor(
    private readonly tenant: TenantService,
    private readonly subs: SuscripcionesService,
    private readonly notificaciones: NotificacionesService,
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

  // Crea el token (no se persiste). Valida asientos del plan de la entidad.
  async crear(
    orgId: string,
    email: string,
    rol: Rol,
    admin: AuthUser,
  ): Promise<{ token: string; expiraEn: string }> {
    if (admin.orgId !== orgId && admin.rol !== 'superadmin') {
      throw new ForbiddenException('Solo puedes invitar a tu propia organizacion.');
    }
    const disponibles = await this.subs.asientosDisponibles({ ...admin, orgId } as AuthUser);
    if (disponibles.libres <= 0) {
      throw new BadRequestException('No hay asientos disponibles en el plan de la entidad.');
    }
    const payload: PayloadInvitacion = { orgId, email, rol, exp: Date.now() + this.ttlMs };
    const b64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
    const token = `${b64}.${this.firmar(b64)}`;
    return { token, expiraEn: new Date(payload.exp).toISOString() };
  }

  verificar(token: string): PayloadInvitacion {
    const [b64, firma] = token.split('.');
    if (!b64 || !firma) throw new BadRequestException('Invitacion mal formada.');
    const esperada = this.firmar(b64);
    const a = Buffer.from(firma);
    const b = Buffer.from(esperada);
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      throw new ForbiddenException('Invitacion con firma invalida.');
    }
    const payload = JSON.parse(Buffer.from(b64, 'base64url').toString('utf8')) as PayloadInvitacion;
    if (Date.now() > payload.exp) {
      throw new ForbiddenException('La invitacion expiro (validez 48h).');
    }
    return payload;
  }

  // Acepta la invitacion: crea el miembro + claims y notifica al admin de la entidad.
  async aceptar(token: string, user: AuthUser): Promise<{ orgId: string; rol: Rol }> {
    const payload = this.verificar(token);
    const miembro = await this.tenant.asignarMiembro(payload.orgId, user.uid, payload.rol);
    await this.notificaciones.notificarAdminsEntidad(
      payload.orgId,
      'invitacion_aceptada',
      'Nuevo veterinario activo',
      `${user.email ?? user.uid} acepto la invitacion y se unio a la entidad.`,
    );
    return { orgId: miembro.orgId, rol: miembro.rol };
  }
}
