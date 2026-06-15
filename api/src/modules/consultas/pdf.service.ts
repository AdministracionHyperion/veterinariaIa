import { BadRequestException, Injectable } from '@nestjs/common';
import PDFDocument from 'pdfkit';
import { FirebaseService } from '../../common/firebase/firebase.service';
import { COLLECTIONS } from '../../common/firebase/collections';
import { StorageService } from '../storage/storage.service';
import { ConsultasRepository } from './consultas.repository';
import { AuthUser } from '../../common/auth/auth-user.interface';
import { assertAcceso, particionTenant } from '../../common/auth/access';
import { AuditoriaService } from '../plataforma/auditoria.service';

export interface ModeloPdf {
  numeroHC: string;
  veterinaria: string;
  paciente: { nombre: string; especie: string; raza: string; sexo: string; color: string; chip: string };
  propietario: { nombre: string; telefono: string };
  motivo: string;
  prioridad: string;
  soap: { subjetivo: string; objetivo: string; analisis: string; plan: string };
  transcripcion: string;
  vetNombre: string;
  matricula?: string;
}

// PDF server-side UNICO (pdfkit). Reglas: solo historias APROBADAS son exportables; el
// almacenamiento esta aislado por tenant (historiales/{tenant}/{id}.pdf) y la exportacion
// queda registrada en auditoria. construirModelo es puro (testeable sin pdfkit).
@Injectable()
export class PdfService {
  constructor(
    private readonly firebase: FirebaseService,
    private readonly storage: StorageService,
    private readonly consultas: ConsultasRepository,
    private readonly auditoria: AuditoriaService,
  ) {}

  async generar(consultaId: string, user: AuthUser): Promise<{ url: string }> {
    const consulta = await this.consultas.getById(consultaId);
    assertAcceso(user, consulta);
    if (consulta.estado !== 'aprobada') {
      throw new BadRequestException('Solo se pueden exportar historias aprobadas.');
    }

    const [consultaRaw, paciente, vet] = await Promise.all([
      this.leerDoc(COLLECTIONS.consultas, consultaId),
      this.leerDoc(COLLECTIONS.pacientes, consulta.pacienteId),
      this.leerDoc(COLLECTIONS.veterinarios, consulta.veterinarioId),
    ]);

    const modelo = this.construirModelo(consultaRaw, paciente, vet);
    const buffer = await this.render(modelo);
    const tenant = consulta.orgId ?? particionTenant(user, consulta);
    const path = `historiales/${tenant}/${consultaId}.pdf`;
    await this.storage.subirBuffer(path, buffer, 'application/pdf');
    const url = await this.storage.signedUrl(path);

    await this.auditoria.registrar({
      accion: 'pdf.exportar',
      actorUid: user.uid,
      orgId: consulta.orgId ?? null,
      recurso: consultaId,
    });
    return { url };
  }

  // Modelo puro a partir de los docs crudos (testeable sin renderizar el PDF).
  construirModelo(
    consulta: Record<string, unknown>,
    paciente: Record<string, unknown>,
    vet: Record<string, unknown>,
  ): ModeloPdf {
    const str = (v: unknown, def = 'N/A'): string =>
      typeof v === 'string' && v.length > 0 ? v : def;
    const soap = (consulta.soap ?? {}) as Record<string, unknown>;
    const prop = (paciente.propietario ?? {}) as Record<string, unknown>;
    return {
      numeroHC: str(consulta.numeroHC, 'S/N'),
      veterinaria: str(vet.veterinaria, 'Clínica Veterinaria'),
      paciente: {
        nombre: str(paciente.nombre),
        especie: str(paciente.especie),
        raza: str(paciente.raza),
        sexo: str(paciente.sexo),
        color: str(paciente.color),
        chip: str(paciente.chip),
      },
      propietario: { nombre: str(prop.nombre), telefono: str(prop.telefono) },
      motivo: str(consulta.motivo, 'No reportado'),
      prioridad: str(consulta.prioridad, 'rutina'),
      soap: {
        subjetivo: str(soap.subjetivo, 'No registrado'),
        objetivo: str(soap.objetivo, 'No registrado'),
        analisis: str(soap.analisis, 'No registrado'),
        plan: str(soap.plan, 'No registrado'),
      },
      transcripcion: str(consulta.transcripcion, ''),
      vetNombre: str(vet.nombre, 'Veterinario'),
      matricula: typeof vet.matriculaProfesional === 'string' ? vet.matriculaProfesional : undefined,
    };
  }

  private async leerDoc(col: string, id?: string): Promise<Record<string, unknown>> {
    if (!id) return {};
    const snap = await this.firebase.firestore.collection(col).doc(id).get();
    return (snap.data() ?? {}) as Record<string, unknown>;
  }

  private render(m: ModeloPdf): Promise<Buffer> {
    return new Promise<Buffer>((resolve, reject) => {
      const doc = new PDFDocument({ size: 'A4', margin: 40 });
      const chunks: Buffer[] = [];
      doc.on('data', (c: Buffer) => chunks.push(c));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      doc.fillColor('#0F6E56').fontSize(20).text('VetIA');
      doc.moveDown(0.2);
      doc.fillColor('#000').fontSize(14).text(`Historia Clínica N° ${m.numeroHC}`);
      doc.fontSize(9).fillColor('#555').text(m.veterinaria);
      doc.fontSize(8).fillColor('#888').text(`Fecha: ${new Date().toLocaleString('es-CO')}`);
      doc.moveDown();

      this.seccion(doc, 'I. Paciente y propietario');
      doc.fontSize(10).fillColor('#000');
      doc.text(`Nombre: ${m.paciente.nombre}    Especie: ${m.paciente.especie}    Raza: ${m.paciente.raza}`);
      doc.text(`Sexo: ${m.paciente.sexo}    Color: ${m.paciente.color}    Chip: ${m.paciente.chip}`);
      doc.text(`Propietario: ${m.propietario.nombre}    Teléfono: ${m.propietario.telefono}`);
      doc.moveDown();

      this.seccion(doc, 'II. Consulta');
      doc.fontSize(10).fillColor('#000');
      doc.text(`Motivo: ${m.motivo}`);
      doc.text(`Prioridad: ${m.prioridad}`);
      doc.moveDown();

      this.seccion(doc, 'III. Nota SOAP');
      doc.fontSize(10).fillColor('#000');
      doc.text(`Subjetivo: ${m.soap.subjetivo}`);
      doc.text(`Objetivo: ${m.soap.objetivo}`);
      doc.text(`Análisis: ${m.soap.analisis}`);
      doc.text(`Plan: ${m.soap.plan}`);
      doc.moveDown();

      if (m.transcripcion) {
        this.seccion(doc, 'IV. Transcripción original');
        doc.fontSize(8).fillColor('#444').text(m.transcripcion);
        doc.moveDown();
      }

      doc.moveDown();
      doc.fontSize(10).fillColor('#000').text(`Dr(a). ${m.vetNombre}`);
      if (m.matricula) doc.text(`Matrícula Profesional: ${m.matricula}`);
      doc.fontSize(7).fillColor('#999').text('Generado por VetIA - Software Clínico Veterinario');
      doc.end();
    });
  }

  private seccion(doc: PDFKit.PDFDocument, titulo: string): void {
    doc.moveDown(0.5).fontSize(12).fillColor('#0F6E56').text(titulo);
    doc.moveDown(0.2);
  }
}
