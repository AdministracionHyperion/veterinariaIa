import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from './roles.decorator';
import { Rol, RequestWithUser } from './auth-user.interface';

// Corre despues del AuthGuard. Si el endpoint declara @Roles(...), exige que el rol
// del claim este en la lista. Si no hay @Roles, deja pasar.
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<Rol[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required || required.length === 0) return true;

    const req = context.switchToHttp().getRequest<RequestWithUser>();
    const rol = req.user?.rol;
    if (!rol || !required.includes(rol)) {
      throw new ForbiddenException('No tienes el rol necesario para esta operacion.');
    }
    return true;
  }
}
