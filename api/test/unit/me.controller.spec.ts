import { MeController } from '../../src/modules/tenant/me.controller';
import { TenantService } from '../../src/modules/tenant/tenant.service';
import { AuthUser } from '../../src/common/auth/auth-user.interface';

describe('MeController', () => {
  const tenantWith = (miembro: { orgId: string; rol: 'admin' | 'vet' } | null) =>
    ({ obtenerMiembro: jest.fn().mockResolvedValue(miembro) }) as unknown as TenantService;

  it('usa los claims del token cuando estan presentes (sin lookup)', async () => {
    const tenant = tenantWith(null);
    const ctrl = new MeController(tenant);
    const user: AuthUser = { uid: 'u1', email: 'a@b.com', orgId: 'orgA', rol: 'admin' };
    const res = await ctrl.me(user);
    expect(res).toEqual({ uid: 'u1', email: 'a@b.com', orgId: 'orgA', rol: 'admin' });
    expect(tenant.obtenerMiembro).not.toHaveBeenCalled();
  });

  it('cae al doc de miembro si faltan claims', async () => {
    const tenant = tenantWith({ orgId: 'orgB', rol: 'vet' });
    const ctrl = new MeController(tenant);
    const res = await ctrl.me({ uid: 'u2' });
    expect(res).toEqual({ uid: 'u2', email: null, orgId: 'orgB', rol: 'vet' });
    expect(tenant.obtenerMiembro).toHaveBeenCalledWith('u2');
  });

  it('devuelve nulls si no hay claims ni membresia', async () => {
    const ctrl = new MeController(tenantWith(null));
    const res = await ctrl.me({ uid: 'u3', email: 'x@y.com' });
    expect(res).toEqual({ uid: 'u3', email: 'x@y.com', orgId: null, rol: null });
  });
});
