import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Request } from 'express';
import { loadQueueConfig } from '../../common/config/env';

// Protege el endpoint worker (/v1/ia/procesar) que llama Cloud Tasks, no un usuario.
// Si hay IA_WORKER_SECRET, exigimos el header x-worker-secret. En prod con OIDC, Cloud Run
// ya valida el token de invocador antes de llegar aca, asi que esto es el cinturon extra.
// Si no hay secreto configurado (dev/emulador), dejamos pasar.
@Injectable()
export class WorkerGuard implements CanActivate {
  private readonly secret = loadQueueConfig().workerSecret;

  canActivate(context: ExecutionContext): boolean {
    if (!this.secret) return true;
    const req = context.switchToHttp().getRequest<Request>();
    const provided = req.header('x-worker-secret');
    if (provided !== this.secret) {
      throw new UnauthorizedException('Worker secret invalido.');
    }
    return true;
  }
}
