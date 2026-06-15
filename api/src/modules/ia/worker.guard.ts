import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Request } from 'express';
import { loadQueueConfig } from '../../common/config/env';

// Protege el endpoint worker (/v1/ia/procesar) que llama Cloud Tasks, no un usuario.
// FAIL-CLOSED: si hay IA_WORKER_SECRET exigimos el header x-worker-secret. Si NO hay secreto
// configurado, solo dejamos pasar en dev/emulador; en produccion denegamos (no fail-open),
// salvo que el invocador venga con OIDC validado por Cloud Run (cabecera de autorizacion del
// service account), que en prod es la barrera real.
@Injectable()
export class WorkerGuard implements CanActivate {
  private readonly secret = loadQueueConfig().workerSecret;

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();

    if (this.secret) {
      const provided = req.header('x-worker-secret');
      if (provided !== this.secret) {
        throw new UnauthorizedException('Worker secret invalido.');
      }
      return true;
    }

    // Sin secreto configurado:
    const esProd = process.env.NODE_ENV === 'production' && !process.env.FIRESTORE_EMULATOR_HOST;
    const tieneOidc = !!req.header('authorization'); // Cloud Run valida el OIDC antes de llegar aca.
    if (esProd && !tieneOidc) {
      throw new UnauthorizedException(
        'Worker no autenticado: configura IA_WORKER_SECRET u OIDC de Cloud Tasks.',
      );
    }
    return true;
  }
}
