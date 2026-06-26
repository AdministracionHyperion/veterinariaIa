import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppError } from '../../lib/errors';

const { api } = vi.hoisted(() => ({
  api: { post: vi.fn() },
}));

vi.mock('../../lib/apiClient', () => ({ apiClient: api }));

import {
  crearEnmiendaConsulta,
  enviarHistorialEmail,
  obtenerUrlPDF,
  obtenerUrlWhatsAppHistorial,
} from './api';

describe('features/consultas/api documentos', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('envia historial por /v1/consultas/:id/email y omite pdfUrl legacy', async () => {
    api.post.mockResolvedValue({ data: { success: true } });

    await expect(
      enviarHistorialEmail('c1', {
        emailDestinatario: 'qa@example.com',
        nombrePropietario: 'QA',
        nombrePaciente: 'Mascota QA',
        nombreVet: 'Vet QA',
        pdfUrl: 'https://legacy-storage/pdf.pdf',
      }),
    ).resolves.toBe(true);

    expect(api.post).toHaveBeenCalledWith('/v1/consultas/c1/email', {
      emailDestinatario: 'qa@example.com',
      nombrePropietario: 'QA',
      nombrePaciente: 'Mascota QA',
      nombreVet: 'Vet QA',
    });
  });

  it('preserva error controlado cuando el proveedor de email no esta configurado', async () => {
    api.post.mockRejectedValue({
      response: {
        status: 409,
        data: {
          code: 'EMAIL_PROVIDER_NOT_CONFIGURED',
          message: 'El envio por correo no esta configurado para esta cuenta.',
        },
      },
    });

    await expect(
      enviarHistorialEmail('c1', {
        emailDestinatario: 'qa@example.com',
        nombrePropietario: 'QA',
        nombrePaciente: 'Mascota QA',
        nombreVet: 'Vet QA',
      }),
    ).rejects.toMatchObject({
      name: 'AppError',
      code: 'EMAIL_PROVIDER_NOT_CONFIGURED',
      message: 'El envio por correo no esta configurado para esta cuenta.',
    } satisfies Partial<AppError>);
  });

  it('genera link de WhatsApp por /v1 para auditar el canal', async () => {
    api.post.mockResolvedValue({ data: { url: 'https://wa.me/573001234567?text=ok' } });

    await expect(obtenerUrlWhatsAppHistorial('c1')).resolves.toBe(
      'https://wa.me/573001234567?text=ok',
    );

    expect(api.post).toHaveBeenCalledWith('/v1/consultas/c1/whatsapp');
  });

  it('genera PDF oficial por /v1 y no requiere blob local', async () => {
    api.post.mockResolvedValue({ data: { url: 'https://storage/pdf.pdf' } });

    await expect(obtenerUrlPDF('c1')).resolves.toBe('https://storage/pdf.pdf');

    expect(api.post).toHaveBeenCalledWith('/v1/consultas/c1/pdf');
  });

  it('crea enmienda enlazada por /v1 sin editar la historia aprobada', async () => {
    api.post.mockResolvedValue({ data: { enmiendaId: 'enm1' } });

    await expect(
      crearEnmiendaConsulta('c1', {
        motivoEnmienda: 'Correccion posterior',
        plan: 'Plan corregido',
      }),
    ).resolves.toEqual({ enmiendaId: 'enm1' });

    expect(api.post).toHaveBeenCalledWith('/v1/consultas/c1/enmienda', {
      motivoEnmienda: 'Correccion posterior',
      plan: 'Plan corregido',
    });
  });

  it('preserva error contractual al generar PDF oficial', async () => {
    api.post.mockRejectedValue({
      response: {
        status: 422,
        data: {
          code: 'PDF_CONTRACT_INCOMPLETE',
          message: 'PDF clinico oficial incompleto: faltan numeroHC, matriculaProfesional.',
        },
      },
    });

    await expect(obtenerUrlPDF('c1')).rejects.toMatchObject({
      name: 'AppError',
      code: 'PDF_CONTRACT_INCOMPLETE',
      message: 'PDF clinico oficial incompleto: faltan numeroHC, matriculaProfesional.',
    } satisfies Partial<AppError>);
  });

  it('preserva error contractual al generar link WhatsApp auditado', async () => {
    api.post.mockRejectedValue({
      response: {
        status: 422,
        data: {
          code: 'PDF_CONTRACT_INCOMPLETE',
          message: 'PDF clinico oficial incompleto: faltan firmaProfesional.',
        },
      },
    });

    await expect(obtenerUrlWhatsAppHistorial('c1')).rejects.toMatchObject({
      name: 'AppError',
      code: 'PDF_CONTRACT_INCOMPLETE',
      message: 'PDF clinico oficial incompleto: faltan firmaProfesional.',
    } satisfies Partial<AppError>);
  });
});
