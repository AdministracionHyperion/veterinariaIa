import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { ConsultasService } from '../../src/modules/consultas/consultas.service';
import { ConsultasRepository } from '../../src/modules/consultas/consultas.repository';
import { ConsumoService } from '../../src/modules/saas/consumo.service';
import { SuscripcionesService } from '../../src/modules/saas/suscripciones.service';
import { ConsultaDoc } from '../../src/modules/consultas/consulta.types';
import { AuthUser } from '../../src/common/auth/auth-user.interface';
import { fakeFirebase } from './saas.fakes';

const user: AuthUser = { uid: 'u1', orgId: 'orgA', rol: 'vet' };

function build(consulta: ConsultaDoc) {
  const { fb, fs } = fakeFirebase();
  // doc crudo de la consulta (con signos vitales) para propagacion.
  fs.store.set(`consultas/${consulta.id}`, {
    signosVitales: { peso: 12, talla: 30 },
    pacienteId: consulta.pacienteId,
  });
  const repoState = { ...consulta };
  const repo = {
    getById: jest.fn(async () => ({ ...repoState })),
    update: jest.fn(async (_id: string, data: Partial<ConsultaDoc>) => {
      Object.assign(repoState, data);
    }),
  } as unknown as ConsultasRepository;
  const consumo = {
    registrarUso: jest.fn(async () => ({ usados: 1, limite: 10, alcanzo80: false, bloqueado: false })),
    puedeGenerar: jest.fn(async () => true),
  } as unknown as ConsumoService;
  const subs = { limiteHistoriasMes: jest.fn(async () => 10) } as unknown as SuscripcionesService;
  const auditoria = { registrar: jest.fn().mockResolvedValue({ id: 'log' }) };
  const notificaciones = {
    crear: jest.fn().mockResolvedValue({ id: 'n' }),
    notificarAdminsEntidad: jest.fn().mockResolvedValue(undefined),
  };
  const svc = new ConsultasService(
    fb,
    repo,
    consumo,
    subs,
    auditoria as never,
    notificaciones as never,
  );
  return { svc, repo, consumo, subs, fs, repoState, auditoria, notificaciones };
}

function buildCrud() {
  const { fb, fs } = fakeFirebase();
  fs.store.set('pacientes/p1', { orgId: 'orgA', veterinarioId: 'u1', nombre: 'Rex' });
  const repoState: ConsultaDoc = { id: 'c-new', orgId: 'orgA', veterinarioId: 'u1', pacienteId: 'p1', estado: 'borrador' };
  const repo = {
    crear: jest.fn(async (data: Omit<ConsultaDoc, 'id'>) => {
      Object.assign(repoState, data, { id: 'c-new' });
      fs.store.set('consultas/c-new', {
        signosVitales: { peso: 12, talla: 30 },
        pacienteId: 'p1',
        orgId: 'orgA',
        veterinarioId: 'u1',
        estado: 'borrador',
      });
      return { ...repoState, fechaHora: new Date(), creadoEn: new Date() };
    }),
    listar: jest.fn(async () => []),
    getById: jest.fn(async () => ({ ...repoState })),
    update: jest.fn(),
    mergeRaw: jest.fn(async (_id: string, data: Record<string, unknown>) => {
      Object.assign(repoState, data);
      const existing = fs.store.get('consultas/c-new') ?? {};
      fs.store.set('consultas/c-new', { ...existing, ...data });
    }),
    eliminar: jest.fn(async (id: string) => {
      fs.store.delete(`consultas/${id}`);
      if (repoState.id === id) repoState.estado = undefined;
    }),
  } as unknown as ConsultasRepository;
  const consumo = {
    registrarUso: jest.fn(),
    puedeGenerar: jest.fn(async () => true),
  } as unknown as ConsumoService;
  const subs = { limiteHistoriasMes: jest.fn(async () => 10) } as unknown as SuscripcionesService;
  const auditoria = { registrar: jest.fn().mockResolvedValue({ id: 'log' }) };
  const notificaciones = {
    crear: jest.fn(),
    notificarAdminsEntidad: jest.fn(),
  };
  const svc = new ConsultasService(
    fb,
    repo,
    consumo,
    subs,
    auditoria as never,
    notificaciones as never,
  );
  return { svc, repo, fs, repoState };
}

describe('ConsultasService.crear', () => {
  it('persiste orgId, veterinarioId y estado borrador', async () => {
    const { svc, repo } = buildCrud();
    const res = await svc.crear({ pacienteId: 'p1' }, user);
    expect(repo.crear).toHaveBeenCalledWith(
      expect.objectContaining({
        pacienteId: 'p1',
        orgId: 'orgA',
        veterinarioId: 'u1',
        estado: 'borrador',
      }),
    );
    expect(res.id).toBe('c-new');
    expect(res.orgId).toBe('orgA');
  });

  it('rechaza paciente inexistente', async () => {
    const { svc } = buildCrud();
    await expect(svc.crear({ pacienteId: 'missing' }, user)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('rechaza paciente de otro tenant', async () => {
    const { svc, fs } = buildCrud();
    fs.store.set('pacientes/p2', { orgId: 'orgB', veterinarioId: 'u2' });
    await expect(svc.crear({ pacienteId: 'p2' }, user)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });
});

describe('ConsultasService.listar', () => {
  it('filtra por orgId del usuario', async () => {
    const { svc, repo } = buildCrud();
    await svc.listar(user);
    expect(repo.listar).toHaveBeenCalledWith({ orgId: 'orgA' }, undefined);
  });

  it('pasa pacienteId opcional al repositorio', async () => {
    const { svc, repo } = buildCrud();
    await svc.listar(user, 'p1');
    expect(repo.listar).toHaveBeenCalledWith({ orgId: 'orgA' }, 'p1');
  });

  it('usuario legacy usa uid en lugar de orgId', async () => {
    const { svc, repo } = buildCrud();
    const legacy: AuthUser = { uid: 'legacy-vet', rol: 'vet' };
    await svc.listar(legacy);
    expect(repo.listar).toHaveBeenCalledWith({ uid: 'legacy-vet' }, undefined);
  });
});

describe('ConsultasService.actualizar', () => {
  it('persiste campos permitidos y actualizadoEn', async () => {
    const { svc, repo, repoState } = buildCrud();
    repoState.id = 'c-new';
    const res = await svc.actualizar('c-new', { motivo: 'tos', transcripcion: 'texto' }, user);
    expect(repo.mergeRaw).toHaveBeenCalledWith(
      'c-new',
      expect.objectContaining({ motivo: 'tos', transcripcion: 'texto', actualizadoEn: expect.anything() }),
    );
    expect(res.motivo).toBe('tos');
  });

  it('rechaza estado aprobada: debe usar POST /aprobar', async () => {
    const { svc, repo, repoState } = buildCrud();
    repoState.id = 'c-new';
    await expect(svc.actualizar('c-new', { estado: 'aprobada' }, user)).rejects.toThrow(
      'Use POST /v1/consultas/:id/aprobar para aprobar la consulta.',
    );
    expect(repo.mergeRaw).not.toHaveBeenCalled();
  });

  it('rechaza PATCH sobre consulta ya aprobada', async () => {
    const { svc, repoState } = buildCrud();
    repoState.id = 'c-new';
    repoState.estado = 'aprobada';
    await expect(svc.actualizar('c-new', { motivo: 'x' }, user)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rechaza consulta de otro tenant', async () => {
    const { svc, repoState } = buildCrud();
    repoState.orgId = 'orgB';
    repoState.veterinarioId = 'u2';
    await expect(svc.actualizar('c-new', { motivo: 'x' }, user)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });
});

describe('ConsultasService.eliminar', () => {
  it('elimina borrador del propio tenant (hard delete)', async () => {
    const { svc, repo, fs, repoState } = buildCrud();
    repoState.id = 'c-new';
    repoState.estado = 'borrador';
    const res = await svc.eliminar('c-new', user);
    expect(res.eliminado).toBe(true);
    expect(repo.eliminar).toHaveBeenCalledWith('c-new');
    expect(fs.store.has('consultas/c-new')).toBe(false);
  });

  it('rechaza eliminar consulta aprobada', async () => {
    const { svc, repoState, repo } = buildCrud();
    repoState.id = 'c-new';
    repoState.estado = 'aprobada';
    await expect(svc.eliminar('c-new', user)).rejects.toBeInstanceOf(BadRequestException);
    expect(repo.eliminar).not.toHaveBeenCalled();
  });

  it('rechaza cross-tenant', async () => {
    const { svc, repoState } = buildCrud();
    repoState.orgId = 'orgB';
    repoState.veterinarioId = 'u2';
    await expect(svc.eliminar('c-new', user)).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rechaza consulta inexistente', async () => {
    const { svc, repo } = buildCrud();
    (repo.getById as jest.Mock).mockRejectedValueOnce(new NotFoundException('no existe'));
    await expect(svc.eliminar('missing', user)).rejects.toBeInstanceOf(NotFoundException);
  });
});

describe('ConsultasService.aprobar', () => {
  it('aprueba un borrador, descuenta 1 del consumo y propaga peso/talla', async () => {
    const { svc, consumo, fs } = build({ id: 'c1', estado: 'borrador', pacienteId: 'p1', orgId: 'orgA' });
    const res = await svc.aprobar('c1', user);
    expect(res.estado).toBe('aprobada');
    expect(consumo.registrarUso).toHaveBeenCalledTimes(1);
    // propago peso/talla al paciente
    expect(fs.store.get('pacientes/p1')).toMatchObject({ ultimoPeso: 12, ultimaTalla: 30 });
  });

  it('re-aprobar una ya aprobada es idempotente: NO descuenta de nuevo', async () => {
    const { svc, consumo } = build({ id: 'c1', estado: 'aprobada', pacienteId: 'p1', orgId: 'orgA' });
    const res = await svc.aprobar('c1', user);
    expect(res.consumo).toBeNull();
    expect(consumo.registrarUso).not.toHaveBeenCalled();
  });

  it('no se puede aprobar una consulta en procesando/error', async () => {
    const { svc } = build({ id: 'c1', estado: 'procesando', pacienteId: 'p1', orgId: 'orgA' });
    await expect(svc.aprobar('c1', user)).rejects.toBeInstanceOf(BadRequestException);
  });
});

describe('ConsultasService.prepararProcesamiento (gate consumo 100%)', () => {
  it('lanza 403 si el consumo esta bloqueado (limite alcanzado)', async () => {
    const { svc, consumo } = build({ id: 'c1', estado: 'borrador', pacienteId: 'p1', orgId: 'orgA' });
    (consumo.puedeGenerar as jest.Mock).mockResolvedValue(false);
    await expect(svc.prepararProcesamiento('c1', user)).rejects.toMatchObject({ status: 403 });
  });

  it('permite y audita soap.inicio cuando hay cupo', async () => {
    const { svc, consumo, auditoria } = build({ id: 'c1', estado: 'borrador', pacienteId: 'p1', orgId: 'orgA' });
    (consumo.puedeGenerar as jest.Mock).mockResolvedValue(true);
    await svc.prepararProcesamiento('c1', user);
    expect(auditoria.registrar).toHaveBeenCalledWith(expect.objectContaining({ accion: 'soap.inicio' }));
  });
});

describe('ConsultasService notificaciones de consumo', () => {
  it('al cruzar 100% notifica consumo_100 al vet', async () => {
    const { svc, consumo, notificaciones } = build({ id: 'c1', estado: 'borrador', pacienteId: 'p1', orgId: 'orgA' });
    (consumo.registrarUso as jest.Mock).mockResolvedValue({ usados: 10, limite: 10, alcanzo80: true, bloqueado: true });
    await svc.aprobar('c1', user);
    expect(notificaciones.crear).toHaveBeenCalledWith(expect.objectContaining({ tipo: 'consumo_100', destinatarioUid: 'u1' }));
  });

  it('al cruzar 80% exacto notifica consumo_80', async () => {
    const { svc, consumo, notificaciones } = build({ id: 'c1', estado: 'borrador', pacienteId: 'p1', orgId: 'orgA' });
    (consumo.registrarUso as jest.Mock).mockResolvedValue({ usados: 8, limite: 10, alcanzo80: true, bloqueado: false });
    await svc.aprobar('c1', user);
    expect(notificaciones.crear).toHaveBeenCalledWith(expect.objectContaining({ tipo: 'consumo_80' }));
  });

  it('por debajo del 80% no notifica', async () => {
    const { svc, consumo, notificaciones } = build({ id: 'c1', estado: 'borrador', pacienteId: 'p1', orgId: 'orgA' });
    (consumo.registrarUso as jest.Mock).mockResolvedValue({ usados: 3, limite: 10, alcanzo80: false, bloqueado: false });
    await svc.aprobar('c1', user);
    expect(notificaciones.crear).not.toHaveBeenCalled();
  });
});

describe('ConsultasService.crearEnmienda', () => {
  it('crea una enmienda enlazada sin sobrescribir la original', async () => {
    const { svc, fs } = build({ id: 'c1', estado: 'aprobada', pacienteId: 'p1', orgId: 'orgA' });
    const { enmiendaId } = await svc.crearEnmienda('c1', user, { plan: 'corregido' });
    expect(enmiendaId).toBeTruthy();
    const enmienda = fs.store.get(`enmiendas/${enmiendaId}`);
    expect(enmienda).toMatchObject({ consultaIdOrigen: 'c1', autorUid: 'u1' });
    // la consulta original sigue intacta (la enmienda es un doc aparte)
    expect(fs.store.get('consultas/c1')).toBeDefined();
  });

  it('solo se enmiendan historias aprobadas', async () => {
    const { svc } = build({ id: 'c1', estado: 'borrador', pacienteId: 'p1', orgId: 'orgA' });
    await expect(svc.crearEnmienda('c1', user, {})).rejects.toBeInstanceOf(BadRequestException);
  });
});
