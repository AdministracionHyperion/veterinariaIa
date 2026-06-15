import { puedeAccederDoc, particionTenant } from '../../src/common/auth/access';
import { AuthUser } from '../../src/common/auth/auth-user.interface';

// La misma logica de aislamiento que aplican las reglas, pero del lado de la API.
describe('access (aislamiento tenant)', () => {
  const conOrg: AuthUser = { uid: 'u1', orgId: 'orgA', rol: 'vet' };
  const legacy: AuthUser = { uid: 'u1' };

  it('mismo tenant: permite', () => {
    expect(puedeAccederDoc(conOrg, { orgId: 'orgA' })).toBe(true);
  });

  it('otro tenant: niega', () => {
    expect(puedeAccederDoc(conOrg, { orgId: 'orgB' })).toBe(false);
  });

  it('usuario legacy (sin org) cae a veterinarioId == uid', () => {
    expect(puedeAccederDoc(legacy, { veterinarioId: 'u1' })).toBe(true);
    expect(puedeAccederDoc(legacy, { veterinarioId: 'otro' })).toBe(false);
  });

  it('particionTenant prefiere orgId; si no, usa vet_<uid>', () => {
    expect(particionTenant(conOrg, { orgId: 'orgA' })).toBe('orgA');
    expect(particionTenant(legacy, { veterinarioId: 'u9' })).toBe('vet_u9');
    expect(particionTenant(legacy)).toBe('vet_u1');
  });
});
