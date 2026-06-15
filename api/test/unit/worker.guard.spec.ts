import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { WorkerGuard } from '../../src/modules/ia/worker.guard';

function ctx(headers: Record<string, string>): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => ({ header: (h: string) => headers[h.toLowerCase()] }),
    }),
  } as unknown as ExecutionContext;
}

describe('WorkerGuard (fail-closed)', () => {
  const OLD = process.env;
  afterEach(() => {
    process.env = OLD;
  });

  it('con secreto: header correcto pasa, incorrecto 401', () => {
    process.env = { ...OLD, IA_WORKER_SECRET: 's3cr3t', QUEUE_DRIVER: 'inmemory' };
    const g = new WorkerGuard();
    expect(g.canActivate(ctx({ 'x-worker-secret': 's3cr3t' }))).toBe(true);
    expect(() => g.canActivate(ctx({ 'x-worker-secret': 'malo' }))).toThrow(UnauthorizedException);
    expect(() => g.canActivate(ctx({}))).toThrow(UnauthorizedException);
  });

  it('sin secreto en dev: pasa', () => {
    process.env = { ...OLD, IA_WORKER_SECRET: '', NODE_ENV: 'development' };
    const g = new WorkerGuard();
    expect(g.canActivate(ctx({}))).toBe(true);
  });

  it('sin secreto en PROD sin OIDC: 401 (no fail-open)', () => {
    process.env = { ...OLD, IA_WORKER_SECRET: '', NODE_ENV: 'production', FIRESTORE_EMULATOR_HOST: '' };
    const g = new WorkerGuard();
    expect(() => g.canActivate(ctx({}))).toThrow(UnauthorizedException);
  });

  it('sin secreto en PROD con OIDC (authorization): pasa', () => {
    process.env = { ...OLD, IA_WORKER_SECRET: '', NODE_ENV: 'production' };
    const g = new WorkerGuard();
    expect(g.canActivate(ctx({ authorization: 'Bearer oidc-token' }))).toBe(true);
  });
});
