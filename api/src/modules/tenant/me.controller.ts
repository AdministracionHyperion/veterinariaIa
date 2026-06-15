import { Body, Controller, Get, Patch } from '@nestjs/common';
import { TenantService } from './tenant.service';
import { AccesoService } from '../plataforma/acceso.service';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import { AuthUser, Rol } from '../../common/auth/auth-user.interface';
import { ActualizarPerfilDto } from './dto/actualizar-perfil.dto';

export interface MeResponse {
  uid: string;
  email: string | null;
  orgId: string | null;
  rol: Rol | null;
  nombre: string | null;
  foto: string | null;
  telefono: string | null;
  whatsapp: string | null;
  ciudad: string | null;
  sede: string | null;
  veterinaria: string | null;
  matriculaProfesional: string | null;
  organizacionNombre: string | null;
}

// GET/PATCH /v1/me -> identidad, claims, membresia y perfil veterinario del usuario actual.
@Controller('me')
export class MeController {
  constructor(
    private readonly tenant: TenantService,
    private readonly acceso: AccesoService,
  ) {}

  @Get()
  async me(@CurrentUser() user: AuthUser): Promise<MeResponse> {
    await this.acceso.validarEmailPermitido(user.email);
    return this.buildMeResponse(user, true);
  }

  @Patch()
  async actualizarPerfil(
    @CurrentUser() user: AuthUser,
    @Body() dto: ActualizarPerfilDto,
  ): Promise<MeResponse> {
    await this.acceso.validarEmailPermitido(user.email);
    await this.tenant.asegurarPerfilVeterinario(user.uid, {
      nombre: user.email ? undefined : 'Veterinario',
      email: user.email ?? null,
    });
    await this.tenant.actualizarPerfilVeterinario(user.uid, { ...dto });
    return this.buildMeResponse(user, false);
  }

  private async buildMeResponse(user: AuthUser, asegurarPerfil: boolean): Promise<MeResponse> {
    const miembro =
      user.orgId && user.rol ? null : await this.tenant.obtenerMiembro(user.uid);
    const orgId = user.orgId ?? miembro?.orgId ?? null;
    const rol = user.rol ?? miembro?.rol ?? null;

    const perfil = asegurarPerfil
      ? await this.tenant.asegurarPerfilVeterinario(user.uid, {
          email: user.email ?? null,
        })
      : (await this.tenant.obtenerPerfilVeterinario(user.uid)) ??
        (await this.tenant.asegurarPerfilVeterinario(user.uid, {
          email: user.email ?? null,
        }));

    const organizacionNombre = orgId ? await this.tenant.obtenerNombreOrganizacion(orgId) : null;

    return {
      uid: user.uid,
      email: user.email ?? perfil.email ?? null,
      orgId,
      rol,
      nombre: perfil.nombre ?? null,
      foto: perfil.foto ?? null,
      telefono: perfil.telefono ?? null,
      whatsapp: perfil.whatsapp ?? null,
      ciudad: perfil.ciudad ?? null,
      sede: perfil.sede ?? null,
      veterinaria: perfil.veterinaria ?? null,
      matriculaProfesional: perfil.matriculaProfesional ?? null,
      organizacionNombre,
    };
  }
}
