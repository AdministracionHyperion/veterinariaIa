import { ForbiddenException } from '@nestjs/common';
import { IaController } from '../../src/modules/ia/ia.controller';
import { IaService } from '../../src/modules/ia/ia.service';
import { SuscripcionesService } from '../../src/modules/saas/suscripciones.service';
import { ConsumoService } from '../../src/modules/saas/consumo.service';
import { AuthUser } from '../../src/common/auth/auth-user.interface';

const user: AuthUser = { uid: 'u1', orgId: 'orgA', rol: 'vet' };

function build() {
  const ia = {
    transcribir: jest.fn(async () => ({ transcripcion: 'texto' })),
    generarSoap: jest.fn(async () => ({
      motivo: 'Control',
      prioridad: 'rutina',
      signosVitales: {},
      subjetivo: 'S',
      objetivo: 'O',
      analisis: 'A',
      plan: 'P',
      medicamentosSugeridos: [],
      diagnosticoEstructurado: [],
    })),
  } as unknown as IaService;
  const subs = {
    assertOperacionPermitida: jest.fn(async () => undefined),
    limiteHistoriasMes: jest.fn(async () => 10),
  } as unknown as SuscripcionesService;
  const consumo = {
    puedeGenerar: jest.fn(async () => true),
  } as unknown as ConsumoService;
  return { controller: new IaController(ia, subs, consumo), ia, subs, consumo };
}

describe('IaController gates', () => {
  it('bloquea transcribir si la suscripcion esta en solo lectura', async () => {
    const { controller, ia, subs } = build();
    (subs.assertOperacionPermitida as jest.Mock).mockRejectedValueOnce(
      new ForbiddenException('solo lectura'),
    );

    await expect(controller.transcribir({ audioBase64: 'abc', mimeType: 'audio/webm' }, user)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    expect(ia.transcribir).not.toHaveBeenCalled();
  });

  it('bloquea SOAP sync si el consumo esta al 100%', async () => {
    const { controller, ia, consumo } = build();
    (consumo.puedeGenerar as jest.Mock).mockResolvedValueOnce(false);

    await expect(controller.soap({ transcripcion: 'texto' }, user)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    expect(ia.generarSoap).not.toHaveBeenCalled();
  });

  it('permite IA sync cuando suscripcion y consumo lo permiten', async () => {
    const { controller, ia, subs, consumo } = build();

    await expect(controller.soap({ transcripcion: 'texto' }, user)).resolves.toMatchObject({
      subjetivo: 'S',
      objetivo: 'O',
    });
    expect(subs.assertOperacionPermitida).toHaveBeenCalledWith(user, 'usar IA');
    expect(consumo.puedeGenerar).toHaveBeenCalledWith(user, 10);
    expect(ia.generarSoap).toHaveBeenCalledWith('texto');
  });
});
