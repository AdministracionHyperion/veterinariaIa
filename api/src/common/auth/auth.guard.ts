import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { FirebaseService } from '../firebase/firebase.service';
import { AuthUser, Rol, RequestWithUser } from './auth-user.interface';
import { IS_PUBLIC_KEY } from './public.decorator';

// Verifica el header Authorization: Bearer <Firebase ID token>, valida el token con
// firebase-admin y cuelga el usuario (con claims orgId/rol) en req.user.
// Las rutas marcadas @Public() (health, worker con su propio secreto) se saltan esto.
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly firebase: FirebaseService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const req = context.switchToHttp().getRequest<RequestWithUser>();
    const token = this.extractToken(req.headers.authorization);
    if (!token) {
      throw new UnauthorizedException('Falta el token Bearer.');
    }

    try {
      const decoded = await this.firebase.auth.verifyIdToken(token);
      const user: AuthUser = {
        uid: decoded.uid,
        email: decoded.email,
        // los claims pueden no existir todavia (usuario legacy sin org).
        orgId: typeof decoded.orgId === 'string' ? decoded.orgId : undefined,
        rol: this.parseRol(decoded.rol),
      };
      req.user = user;
      return true;
    } catch {
      // no logueamos el token, obvio. Solo que fallo la verificacion.
      throw new UnauthorizedException('Token invalido o expirado.');
    }
  }

  private extractToken(header?: string): string | null {
    if (!header) return null;
    const [scheme, value] = header.split(' ');
    return scheme === 'Bearer' && value ? value : null;
  }

  private parseRol(rol: unknown): Rol | undefined {
    return rol === 'superadmin' || rol === 'admin' || rol === 'vet' || rol === 'asistente'
      ? rol
      : undefined;
  }
}
