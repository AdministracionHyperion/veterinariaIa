import { Injectable } from '@nestjs/common';
import PDFDocument from 'pdfkit';
import { FirebaseService } from '../../common/firebase/firebase.service';
import { COLLECTIONS } from '../../common/firebase/collections';
import { StorageService } from '../storage/storage.service';
import { ConsultasRepository } from './consultas.repository';
import { AuthUser } from '../../common/auth/auth-user.interface';
import { assertAcceso } from '../../common/auth/access';

// Genera el PDF de la historia clinica server-side y devuelve una signed URL.
// El front hoy arma el PDF con jsPDF en el navegador; aca lo replicamos con pdfkit para
// que viva detras de la API (mismo contrato: POST /v1/consultas/:id/pdf -> { url }).
// No clonamos pixel a pixel el layout de jsPDF (eso es cosmetico); generamos un PDF
// clinico equivalente con los mismos datos.
@Injectable()
export class PdfService {
  constructor(
    private readonly firebase: FirebaseService,
    private readonly storage: StorageService,
    private readonly consultas: ConsultasRepository,
  ) {}

  async generar(consultaId: string, user: AuthUser): Promise<{ url: string }> {
    const consulta = await this.consultas.getById(consultaId);
    assertAcceso(user, consulta);

    // leemos el doc crudo aparte: ConsultaDoc no trae soap/motivo/etc (solo lo que el
    // backend necesita para autorizar), y para el PDF si los queremos todos.
    const [consultaRaw, paciente, vet] = await Promise.all([
      this.leerDoc(COLLECTIONS.consultas, consultaId),
      this.leerDoc(COLLECTIONS.pacientes, consulta.pacienteId),
      this.leerDoc(COLLECTIONS.veterinarios, consulta.veterinarioId),
    ]);

    const buffer = await this.render(consultaRaw, paciente, vet);
    const path = `historiales/${consultaId}.pdf`;
    await this.storage.subirBuffer(path, buffer, 'application/pdf');
    const url = await this.storage.signedUrl(path);
    return { url };
  }

  private async leerDoc(
    col: string,
    id?: string,
  ): Promise<Record<string, unknown>> {
    if (!id) return {};
    const snap = await this.firebase.firestore.collection(col).doc(id).get();
    return (snap.data() ?? {}) as Record<string, unknown>;
  }

  // pdfkit escribe a un stream; lo juntamos en un Buffer para subirlo a Storage.
  private render(
    consulta: Record<string, unknown>,
    paciente: Record<string, unknown>,
    vet: Record<string, unknown>,
  ): Promise<Buffer> {
    const str = (v: unknown, def = 'N/A'): string =>
      typeof v === 'string' && v.length > 0 ? v : def;
    const soap = (consulta.soap ?? {}) as Record<string, unknown>;
    const prop = (paciente.propietario ?? {}) as Record<string, unknown>;

    return new Promise<Buffer>((resolve, reject) => {
      const doc = new PDFDocument({ size: 'A4', margin: 40 });
      const chunks: Buffer[] = [];
      doc.on('data', (c: Buffer) => chunks.push(c));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      doc.fillColor('#0F6E56').fontSize(20).text('VetIA', { continued: false });
      doc.moveDown(0.2);
      doc.fillColor('#000').fontSize(14).text(`Historia Clínica N° ${str(consulta.numeroHC, 'S/N')}`);
      doc.fontSize(9).fillColor('#555').text(str(vet.veterinaria, 'Clínica Veterinaria'));
      doc.moveDown();

      this.seccion(doc, 'I. Paciente y propietario');
      doc.fontSize(10).fillColor('#000');
      doc.text(`Nombre: ${str(paciente.nombre)}    Especie: ${str(paciente.especie)}    Raza: ${str(paciente.raza)}`);
      doc.text(`Sexo: ${str(paciente.sexo)}    Color: ${str(paciente.color)}    Chip: ${str(paciente.chip)}`);
      doc.text(`Propietario: ${str(prop.nombre)}    Teléfono: ${str(prop.telefono)}`);
      doc.moveDown();

      this.seccion(doc, 'II. Consulta');
      doc.fontSize(10).fillColor('#000');
      doc.text(`Motivo: ${str(consulta.motivo, 'No reportado')}`);
      doc.text(`Prioridad: ${str(consulta.prioridad, 'rutina')}`);
      doc.moveDown();

      this.seccion(doc, 'III. Nota SOAP');
      doc.fontSize(10).fillColor('#000');
      doc.text(`Subjetivo: ${str(soap.subjetivo, 'No registrado')}`);
      doc.text(`Objetivo: ${str(soap.objetivo, 'No registrado')}`);
      doc.text(`Análisis: ${str(soap.analisis, 'No registrado')}`);
      doc.text(`Plan: ${str(soap.plan, 'No registrado')}`);
      doc.moveDown(2);

      doc.fontSize(10).fillColor('#000').text(`Dr(a). ${str(vet.nombre, 'Veterinario')}`);
      if (typeof vet.matriculaProfesional === 'string') {
        doc.text(`Matrícula Profesional: ${vet.matriculaProfesional}`);
      }
      doc.fontSize(7).fillColor('#999').text('Generado por VetIA - Software Clínico Veterinario');

      doc.end();
    });
  }

  private seccion(doc: PDFKit.PDFDocument, titulo: string): void {
    doc.moveDown(0.5).fontSize(12).fillColor('#0F6E56').text(titulo);
    doc.moveDown(0.2);
  }
}
