import { obtenerMe } from '../features/tenant/api';
import type { Miembro, Organizacion } from '../types';

export interface OrgContext {
  orgId: string | null;
  rol: Miembro['rol'] | null;
  organizacion: Organizacion | null;
}

const SIN_ORG: OrgContext = { orgId: null, rol: null, organizacion: null };

export const resolveOrgContext = async (uid: string): Promise<OrgContext> => {
  void uid;
  try {
    const me = await obtenerMe();
    return {
      orgId: me.orgId ?? null,
      rol: (me.rol as Miembro['rol'] | null) ?? null,
      organizacion: null,
    };
  } catch {
    return SIN_ORG;
  }
};
