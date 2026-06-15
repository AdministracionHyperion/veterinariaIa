import { BadRequestException } from '@nestjs/common';

// pdfkit arrastra fontkit (datos de fuentes) que jest no resuelve; lo mockeamos con un
// PDFDocument minimo que emite 'end' con un buffer. Asi probamos la logica, no el render real.
jest.mock('pdfkit', () => {
  const { EventEmitter } = jest.requireActual<typeof import('events')>('events');
  return class FakePDFDocument extends EventEmitter {
    fillColor() {
      return this;
    }
    fontSize() {
      return this;
    }
    text() {
      return this;
    }
    moveDown() {
      return this;
    }
    end() {
      setImmediate(() => {
        this.emit('data', Buffer.from('pdf'));
        this.emit('end');
      });
    }
  };
});

import { PdfService } from '../../src/modules/consultas/pdf.service';
import { ConsultasRepository } from '../../src/modules/consultas/consultas.repository';
import { StorageService } from '../../src/modules/storage/storage.service';
import { AuditoriaService } from '../../src/modules/plataforma/auditoria.service';
import { FirebaseService } from '../../src/common/firebase/firebase.service';
import { ConsultaDoc } from '../../src/modules/consultas/consulta.types';
import { AuthUser } from '../../src/common/auth/auth-user.interface';

const user: AuthUser = { uid: 'u1', orgId: 'orgA', rol: 'vet' };
const otro: AuthUser = { uid: 'u2', orgId: 'orgB', rol: 'vet' };

const envSnapshot = { ...process.env };

function build(consulta: ConsultaDoc) {
  const fbDocs: Record<string, Record<string, unknown>> = {
    [`consultas/${consulta.id}`]: {
      numeroHC: 'HC000010',
      motivo: 'tos',
      soap: { subjetivo: 'sub', objetivo: 'obj', analisis: 'an', plan: 'pl' },
      transcripcion: 'el perro tose',
      pacienteId: consulta.pacienteId,
    },
    'pacientes/p1': { nombre: 'Rex', especie: 'Canino', propietario: { nombre: 'Ana', telefono: '300' } },
    'veterinarios/u1': { nombre: 'Dra. Sol', veterinaria: 'VetSol' },
  };
  const firestore = {
    collection: (col: string) => ({
      doc: (id: string) => ({
        get: async () => ({ data: () => fbDocs[`${col}/${id}`] }),
      }),
    }),
  };
  const fb = { firestore } as unknown as FirebaseService;
  const repo = { getById: jest.fn(async () => ({ ...consulta })) } as unknown as ConsultasRepository;
  const storage = {
    subirBuffer: jest.fn(async () => undefined),
    signedUrl: jest.fn(async (path: string) => `https://signed/${path}`),
  } as unknown as StorageService;
  const auditoria = { registrar: jest.fn(async () => ({ id: 'log1' })) } as unknown as AuditoriaService;
  return { svc: new PdfService(fb, storage, repo, auditoria), storage, auditoria };
}

describe('PdfService', () => {
  afterEach(() => {
    process.env = { ...envSnapshot };
  });

  it('construirModelo arma S/O/A/P, paciente y transcripcion', () => {
    const { svc } = build({ id: 'c1', estado: 'aprobada', pacienteId: 'p1', orgId: 'orgA' });
    const modelo = svc.construirModelo(
      { numeroHC: 'HC1', motivo: 'tos', soap: { subjetivo: 's' }, transcripcion: 't' },
      { nombre: 'Rex', propietario: { nombre: 'Ana' } },
      { nombre: 'Dra' },
    );
    expect(modelo.numeroHC).toBe('HC1');
    expect(modelo.soap.subjetivo).toBe('s');
    expect(modelo.paciente.nombre).toBe('Rex');
    expect(modelo.transcripcion).toBe('t');
  });

  it('exporta aprobada en emulador: sube PDF y devuelve URL proxy /pdf/download', async () => {
    process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8080';
    process.env.PORT = '8081';
    const { svc, storage, auditoria } = build({
      id: 'c1',
      estado: 'aprobada',
      pacienteId: 'p1',
      orgId: 'orgA',
      veterinarioId: 'u1',
    });
    const res = await svc.generar('c1', user);
    expect(res.url).toBe('http://127.0.0.1:8081/v1/consultas/c1/pdf/download');
    expect(storage.subirBuffer).toHaveBeenCalledWith(
      'historiales/orgA/c1.pdf',
      expect.any(Buffer),
      'application/pdf',
    );
    expect(storage.signedUrl).not.toHaveBeenCalled();
    expect(auditoria.registrar).toHaveBeenCalledWith(
      expect.objectContaining({ accion: 'pdf.exportar', recurso: 'c1' }),
    );
  });

  it('exporta aprobada sin emulador: sube PDF y devuelve signed URL de Storage', async () => {
    delete process.env.FIRESTORE_EMULATOR_HOST;
    const { svc, storage, auditoria } = build({
      id: 'c1',
      estado: 'aprobada',
      pacienteId: 'p1',
      orgId: 'orgA',
      veterinarioId: 'u1',
    });
    const res = await svc.generar('c1', user);
    expect(res.url).toContain('historiales/orgA/c1.pdf');
    expect(storage.subirBuffer).toHaveBeenCalledWith(
      'historiales/orgA/c1.pdf',
      expect.any(Buffer),
      'application/pdf',
    );
    expect(storage.signedUrl).toHaveBeenCalledWith('historiales/orgA/c1.pdf');
    expect(auditoria.registrar).toHaveBeenCalledWith(
      expect.objectContaining({ accion: 'pdf.exportar', recurso: 'c1' }),
    );
  });

  it('borrador NO es exportable', async () => {
    const { svc } = build({ id: 'c1', estado: 'borrador', pacienteId: 'p1', orgId: 'orgA', veterinarioId: 'u1' });
    await expect(svc.generar('c1', user)).rejects.toBeInstanceOf(BadRequestException);
  });

  it('cross-tenant: no exporta consulta de otra org', async () => {
    const { svc } = build({ id: 'c1', estado: 'aprobada', pacienteId: 'p1', orgId: 'orgA', veterinarioId: 'u1' });
    await expect(svc.generar('c1', otro)).rejects.toThrow();
  });
});
