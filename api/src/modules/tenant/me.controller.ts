import { Controller, Get } from '@nestjs/common';
import { TenantService } from './tenant.service';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import { AuthUser, Rol } from '../../common/auth/auth-user.interface';

export interface MeResponse {
  uid: string;
  email: string | null;
  orgId: string | null;
  rol: Rol | null;
}

// GET /v1/me -> identidad + claims + membresia del usuario actual. El front lo usa
// para decidir navegacion/permisos sin lookups extra (los claims viajan en el token).
@Controller('me')
export class MeController {
  constructor(private readonly tenant: TenantService) {}

  @Get()
  async me(@CurrentUser() user: AuthUser): Promise<MeResponse> {
    // preferimos los claims del token; si faltan, caemos al doc de miembro.
    const miembro = user.orgId && user.rol ? null : await this.tenant.obtenerMiembro(user.uid);
    return {
      uid: user.uid,
      email: user.email ?? null,
      orgId: user.orgId ?? miembro?.orgId ?? null,
      rol: user.rol ?? miembro?.rol ?? null,
    };
  }
}
