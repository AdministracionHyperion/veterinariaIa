import { ConflictException } from '@nestjs/common';
import { ConsultasController } from '../../src/modules/consultas/consultas.controller';
import { EMAIL_PROVIDER_NOT_CONFIGURED } from '../../src/modules/email/email.service';
import type { AuthUser } from '../../src/common/auth/auth-user.interface';

describe('ConsultasController email', () => {
  it('devuelve error controlado sin generar PDF si el proveedor de email no esta configurado', async () => {
    const providerError = new ConflictException({
      code: EMAIL_PROVIDER_NOT_CONFIGURED,
      message: 'Email no configurado.',
    });
    const pdf = { generar: jest.fn(), auditarCanal: jest.fn() };
    const email = {
      assertProviderConfigurado: jest.fn(() => {
        throw providerError;
      }),
      enviarHistorial: jest.fn(),
    };
    const consultas = {
      getById: jest.fn().mockResolvedValue({
        id: 'c1',
        orgId: 'org1',
        veterinarioId: 'vet1',
      }),
    };
    const controller = new ConsultasController(
      {} as never,
      pdf as never,
      {} as never,
      email as never,
      {} as never,
      consultas as never,
    );
    const user = { uid: 'vet1', rol: 'vet', orgId: 'org1' } as AuthUser;

    await expect(
      controller.enviarEmail(
        'c1',
        {
          emailDestinatario: 'qa@example.com',
          nombrePaciente: 'Mascota QA',
          nombrePropietario: 'Propietario QA',
          nombreVet: 'Vet QA',
        },
        user,
      ),
    ).rejects.toBe(providerError);

    expect(email.assertProviderConfigurado).toHaveBeenCalledTimes(1);
    expect(pdf.auditarCanal).toHaveBeenCalledWith(
      'c1',
      user,
      'email',
      'failed',
      expect.objectContaining({ code: EMAIL_PROVIDER_NOT_CONFIGURED }),
    );
    expect(pdf.generar).not.toHaveBeenCalled();
    expect(email.enviarHistorial).not.toHaveBeenCalled();
  });

  it('audita email mocked cuando el envio es aceptado en modo mock', async () => {
    const pdf = {
      generar: jest.fn().mockResolvedValue({ url: 'http://127.0.0.1/v1/consultas/c1/pdf/download' }),
      auditarCanal: jest.fn(),
    };
    const email = {
      assertProviderConfigurado: jest.fn(),
      enviarHistorial: jest.fn().mockResolvedValue({ success: true, mock: true, messageId: 'mock-1' }),
    };
    const consultas = {
      getById: jest.fn().mockResolvedValue({
        id: 'c1',
        orgId: 'org1',
        veterinarioId: 'vet1',
      }),
    };
    const controller = new ConsultasController(
      {} as never,
      pdf as never,
      {} as never,
      email as never,
      {} as never,
      consultas as never,
    );
    const user = { uid: 'vet1', rol: 'vet', orgId: 'org1' } as AuthUser;

    await expect(
      controller.enviarEmail(
        'c1',
        {
          emailDestinatario: 'qa@example.com',
          nombrePaciente: 'Mascota QA',
          nombrePropietario: 'Propietario QA',
          nombreVet: 'Vet QA',
        },
        user,
      ),
    ).resolves.toEqual(expect.objectContaining({ success: true, mock: true }));

    expect(pdf.generar).toHaveBeenCalledWith('c1', user);
    expect(email.enviarHistorial).toHaveBeenCalledWith(
      expect.objectContaining({
        emailDestinatario: 'qa@example.com',
        pdfUrl: 'http://127.0.0.1/v1/consultas/c1/pdf/download',
      }),
    );
    expect(pdf.auditarCanal).toHaveBeenCalledWith(
      'c1',
      user,
      'email',
      'mocked',
      expect.objectContaining({ emailDestinatario: 'qa@example.com', messageId: 'mock-1' }),
    );
  });

  it('no audita email exitoso si el PDF falla por contrato clinico', async () => {
    const contractError = new Error('PDF clinico oficial incompleto: faltan numeroHC.');
    const pdf = {
      generar: jest.fn().mockRejectedValue(contractError),
      auditarCanal: jest.fn(),
    };
    const email = {
      assertProviderConfigurado: jest.fn(),
      enviarHistorial: jest.fn(),
    };
    const consultas = {
      getById: jest.fn().mockResolvedValue({
        id: 'c1',
        orgId: 'org1',
        veterinarioId: 'vet1',
      }),
    };
    const controller = new ConsultasController(
      {} as never,
      pdf as never,
      {} as never,
      email as never,
      {} as never,
      consultas as never,
    );
    const user = { uid: 'vet1', rol: 'vet', orgId: 'org1' } as AuthUser;

    await expect(
      controller.enviarEmail(
        'c1',
        {
          emailDestinatario: 'qa@example.com',
          nombrePaciente: 'Mascota QA',
          nombrePropietario: 'Propietario QA',
          nombreVet: 'Vet QA',
        },
        user,
      ),
    ).rejects.toBe(contractError);

    expect(email.enviarHistorial).not.toHaveBeenCalled();
    expect(pdf.auditarCanal).not.toHaveBeenCalled();
  });
});
