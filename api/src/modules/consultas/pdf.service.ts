import { BadRequestException, Injectable } from '@nestjs/common';
import PDFDocument from 'pdfkit';
import { FirebaseService } from '../../common/firebase/firebase.service';
import { COLLECTIONS } from '../../common/firebase/collections';
import { StorageService } from '../storage/storage.service';
import { ConsultasRepository } from './consultas.repository';
import { AuthUser } from '../../common/auth/auth-user.interface';
import { assertAcceso, particionTenant } from '../../common/auth/access';
import { AuditoriaService } from '../plataforma/auditoria.service';
import { loadAppConfig } from '../../common/config/env';

const ND = 'No documentado';
const FECHA_COLOMBIA = 'America/Bogota';

const COLOR = {
  brand: '#0F6E56',
  brandDark: '#0A4D3C',
  brandLight: '#E8F5F1',
  text: '#1A1A1A',
  muted: '#6B7280',
  border: '#D1D5DB',
  white: '#FFFFFF',
} as const;

const PRIORIDAD_LABELS: Record<string, string> = {
  urgente: 'Urgente',
  rutina: 'Rutina',
  seguimiento: 'Seguimiento',
  brigada: 'Brigada',
};

const SEXO_LABELS: Record<string, string> = {
  macho: 'Macho',
  hembra: 'Hembra',
  desconocido: 'Desconocido',
};

const ESTADO_REPRODUCTIVO_LABELS: Record<string, string> = {
  entero: 'Entero',
  castrado: 'Castrado',
  esterilizado: 'Esterilizado',
  desconocido: 'Desconocido',
};

export interface MedicamentoPdf {
  nombre: string;
  dosis: string;
  via: string;
  frecuencia: string;
  duracion: string;
  indicacion: string;
}

export interface VitalPdf {
  label: string;
  value: string;
}

export interface ModeloPdf {
  entidad: {
    nombre: string;
    sede: string;
    ciudad: string;
    telefono: string;
  };
  numeroHC: string;
  fechaConsulta: string;
  fechaImpresion: string;
  prioridad: string;
  motivo: string;
  propietario: {
    nombre: string;
    telefono: string;
    email: string;
    whatsapp: string;
  };
  paciente: {
    codigo: string;
    nombre: string;
    especie: string;
    raza: string;
    sexo: string;
    estadoReproductivo: string;
    edad: string;
    color: string;
    chip: string;
  };
  anamnesis: string;
  examenFisico: {
    vitales: VitalPdf[];
    hallazgos: string;
  };
  revisionSistemas: string;
  soap: { subjetivo: string; objetivo: string; analisis: string; plan: string };
  diagnostico: string;
  examenesComplementarios: string;
  planTerapeutico: string;
  medicamentos: MedicamentoPdf[];
  evolucion: string;
  observaciones: string;
  vetNombre: string;
  matricula: string;
  /** @deprecated Usar entidad.nombre; se mantiene por compatibilidad interna. */
  veterinaria: string;
  transcripcion: string;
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

    const [consultaRaw, paciente, vet, entidad] = await Promise.all([
      this.leerDoc(COLLECTIONS.consultas, consultaId),
      this.leerDoc(COLLECTIONS.pacientes, consulta.pacienteId),
      this.leerDoc(COLLECTIONS.veterinarios, consulta.veterinarioId),
      this.leerDoc(COLLECTIONS.organizaciones, consulta.orgId),
    ]);

    const modelo = this.construirModelo(consultaRaw, paciente, vet, entidad);
    const buffer = await this.render(modelo);
    const tenant = consulta.orgId ?? particionTenant(user, consulta);
    const path = `historiales/${tenant}/${consultaId}.pdf`;
    await this.storage.subirBuffer(path, buffer, 'application/pdf');
    const url = await this.urlAccesoPdf(consultaId, path);

    await this.auditoria.registrar({
      accion: 'pdf.exportar',
      actorUid: user.uid,
      orgId: consulta.orgId ?? null,
      recurso: consultaId,
    });
    return { url };
  }

  /** Descarga el PDF ya generado (Admin SDK; no depende de reglas del Storage emulator). */
  async descargar(
    consultaId: string,
    user: AuthUser,
  ): Promise<{ buffer: Buffer; filename: string }> {
    const consulta = await this.consultas.getById(consultaId);
    assertAcceso(user, consulta);
    if (consulta.estado !== 'aprobada') {
      throw new BadRequestException('Solo se pueden exportar historias aprobadas.');
    }
    const tenant = consulta.orgId ?? particionTenant(user, consulta);
    const path = `historiales/${tenant}/${consultaId}.pdf`;
    const { buffer } = await this.storage.descargar(path);
    const numero = consulta.numeroHC ?? consultaId;
    return { buffer, filename: `HC_${numero}.pdf` };
  }

  private async urlAccesoPdf(consultaId: string, storagePath: string): Promise<string> {
    const cfg = loadAppConfig();
    if (cfg.useEmulators) {
      return `http://127.0.0.1:${cfg.port}/${cfg.apiPrefix}/consultas/${consultaId}/pdf/download`;
    }
    return this.storage.signedUrl(storagePath);
  }

  // Modelo puro a partir de los docs crudos (testeable sin renderizar el PDF).
  construirModelo(
    consulta: Record<string, unknown>,
    paciente: Record<string, unknown>,
    vet: Record<string, unknown>,
    entidad: Record<string, unknown> = {},
  ): ModeloPdf {
    const str = (v: unknown, def = ND): string =>
      typeof v === 'string' && v.trim().length > 0 ? v.trim() : def;
    const numStr = (v: unknown, suffix: string): string | null => {
      if (typeof v === 'number' && !Number.isNaN(v)) return `${v}${suffix}`;
      return null;
    };

    const soap = (consulta.soap ?? {}) as Record<string, unknown>;
    const prop = (paciente.propietario ?? {}) as Record<string, unknown>;
    const sv = (consulta.signosVitales ?? {}) as Record<string, unknown>;

    const nombreEntidad =
      typeof entidad.nombre === 'string' && entidad.nombre.length > 0
        ? entidad.nombre
        : str(vet.veterinaria, ND);

    const ciudadEntidad =
      typeof entidad.ciudad === 'string' && entidad.ciudad.length > 0
        ? entidad.ciudad
        : str(vet.ciudad, ND);

    const telefonoEntidad = str(vet.telefono, str(vet.whatsapp, ND));

    const vitales: VitalPdf[] = [
      { label: 'Peso', value: numStr(sv.peso, ' kg') ?? ND },
      { label: 'Talla', value: numStr(sv.talla, ' cm') ?? ND },
      { label: 'Temperatura', value: numStr(sv.temperatura, ' °C') ?? ND },
      { label: 'Frec. cardiaca', value: numStr(sv.frecuenciaCardiaca, ' lpm') ?? ND },
      { label: 'Frec. respiratoria', value: numStr(sv.frecuenciaRespiratoria, ' rpm') ?? ND },
      {
        label: 'Cond. corporal',
        value: numStr(sv.condicionCorporal, '/5') ?? ND,
      },
    ];

    const revisionPartes: string[] = [];
    if (typeof sv.mucosas === 'string' && sv.mucosas.trim()) {
      revisionPartes.push(`Mucosas: ${sv.mucosas.trim()}`);
    }
    if (typeof sv.deshidratacion === 'string' && sv.deshidratacion.trim()) {
      revisionPartes.push(`Deshidratación: ${sv.deshidratacion.trim()}`);
    }
    if (typeof sv.pulso === 'string' && sv.pulso.trim()) {
      revisionPartes.push(`Pulso: ${sv.pulso.trim()}`);
    }

    const medicamentos = this.parseMedicamentos(soap.medicamentosSugeridos);

    const motivo = str(consulta.motivo, ND);
    const subjetivo = str(soap.subjetivo, ND);
    const anamnesis =
      motivo !== ND && subjetivo !== ND
        ? `Motivo de consulta: ${motivo}\n\n${subjetivo}`
        : motivo !== ND
          ? `Motivo de consulta: ${motivo}`
          : subjetivo;

    const observacionesPartes: string[] = [];
    const transcripcion = str(consulta.transcripcion, '');
    if (transcripcion) observacionesPartes.push(`Transcripción original:\n${transcripcion}`);
    const notasPaciente = str(paciente.notas, '');
    if (notasPaciente && notasPaciente !== ND) {
      observacionesPartes.push(`Notas del paciente:\n${notasPaciente}`);
    }

    const prioridadRaw = typeof consulta.prioridad === 'string' ? consulta.prioridad : 'rutina';
    const sexoRaw = typeof paciente.sexo === 'string' ? paciente.sexo : '';
    const estadoRepRaw =
      typeof paciente.estadoReproductivo === 'string' ? paciente.estadoReproductivo : '';

    return {
      entidad: {
        nombre: nombreEntidad,
        sede: str(vet.sede, ND),
        ciudad: ciudadEntidad,
        telefono: telefonoEntidad,
      },
      numeroHC: str(consulta.numeroHC, 'S/N'),
      fechaConsulta: formatFechaHora(consulta.fechaHora ?? consulta.creadoEn),
      fechaImpresion: formatFechaHora(new Date()),
      prioridad: PRIORIDAD_LABELS[prioridadRaw] ?? prioridadRaw,
      motivo,
      propietario: {
        nombre: str(prop.nombre),
        telefono: str(prop.telefono),
        email: str(prop.email),
        whatsapp: str(prop.whatsapp),
      },
      paciente: {
        codigo: str(paciente.codigo, ND),
        nombre: str(paciente.nombre),
        especie: str(paciente.especie),
        raza: str(paciente.raza),
        sexo: SEXO_LABELS[sexoRaw] ?? (sexoRaw || ND),
        estadoReproductivo: ESTADO_REPRODUCTIVO_LABELS[estadoRepRaw] ?? (estadoRepRaw || ND),
        edad: calcEdad(paciente.fechaNacimiento, paciente.edad),
        color: str(paciente.color),
        chip: str(paciente.chip),
      },
      anamnesis,
      examenFisico: {
        vitales,
        hallazgos: str(soap.objetivo, ND),
      },
      revisionSistemas: revisionPartes.length > 0 ? revisionPartes.join('\n') : ND,
      soap: {
        subjetivo: str(soap.subjetivo, ND),
        objetivo: str(soap.objetivo, ND),
        analisis: str(soap.analisis, ND),
        plan: str(soap.plan, ND),
      },
      diagnostico: str(soap.analisis, ND),
      examenesComplementarios: ND,
      planTerapeutico: str(soap.plan, ND),
      medicamentos,
      evolucion: ND,
      observaciones: observacionesPartes.length > 0 ? observacionesPartes.join('\n\n') : ND,
      vetNombre: str(vet.nombre, 'Veterinario'),
      matricula:
        typeof vet.matriculaProfesional === 'string' && vet.matriculaProfesional.trim()
          ? vet.matriculaProfesional.trim()
          : ND,
      veterinaria: nombreEntidad,
      transcripcion,
    };
  }

  private parseMedicamentos(raw: unknown): MedicamentoPdf[] {
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((m): m is Record<string, unknown> => typeof m === 'object' && m !== null)
      .map((m) => ({
        nombre: typeof m.nombre === 'string' ? m.nombre : ND,
        dosis: typeof m.dosis === 'string' ? m.dosis : ND,
        via: typeof m.via === 'string' ? m.via : ND,
        frecuencia: typeof m.frecuencia === 'string' ? m.frecuencia : ND,
        duracion: typeof m.duracion === 'string' ? m.duracion : ND,
        indicacion: typeof m.indicacion === 'string' ? m.indicacion : ND,
      }))
      .filter((m) => m.nombre !== ND || m.dosis !== ND);
  }

  async generarHistorialCompleto(pacienteId: string, user: AuthUser): Promise<{ url: string }> {
    const paciente = await this.leerDoc(COLLECTIONS.pacientes, pacienteId);
    assertAcceso(user, paciente as { orgId?: string; veterinarioId?: string });

    const snap = await this.firebase.firestore
      .collection(COLLECTIONS.consultas)
      .where('pacienteId', '==', pacienteId)
      .get();
    const aprobadas: Record<string, unknown>[] = snap.docs
      .map((d): Record<string, unknown> => ({ id: d.id, ...(d.data() as Record<string, unknown>) }))
      .filter((c) => (c as Record<string, unknown>).estado === 'aprobada');
    if (aprobadas.length === 0) {
      throw new BadRequestException('El paciente no tiene historias aprobadas para exportar.');
    }

    const orgId = (paciente.orgId as string | undefined) ?? user.orgId;
    const [vet, entidad] = await Promise.all([
      this.leerDoc(COLLECTIONS.veterinarios, (paciente.veterinarioId as string) ?? user.uid),
      this.leerDoc(COLLECTIONS.organizaciones, orgId),
    ]);
    const modelos = aprobadas.map((c) => this.construirModelo(c, paciente, vet, entidad));
    const buffer = await this.renderHistorial(modelos);

    const tenant = orgId ?? particionTenant(user, paciente as { orgId?: string; veterinarioId?: string });
    const path = `historiales/${tenant}/paciente-${pacienteId}.pdf`;
    await this.storage.subirBuffer(path, buffer, 'application/pdf');
    const url = await this.storage.signedUrl(path);

    await this.auditoria.registrar({
      accion: 'pdf.exportar',
      actorUid: user.uid,
      orgId: orgId ?? null,
      recurso: `paciente:${pacienteId}`,
      meta: { historialCompleto: true, consultas: aprobadas.length },
    });
    return { url };
  }

  private renderHistorial(modelos: ModeloPdf[]): Promise<Buffer> {
    return new Promise<Buffer>((resolve, reject) => {
      const doc = new PDFDocument({
        size: 'A4',
        margins: { top: 50, bottom: 70, left: 50, right: 50 },
        bufferPages: true,
      });
      const chunks: Buffer[] = [];
      doc.on('data', (c: Buffer) => chunks.push(c));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      const ctx = new PdfLayout(doc);
      const cab = modelos[0];
      ctx.drawPortadaHistorial(cab, modelos.length);

      modelos.forEach((m, i) => {
        if (i > 0) doc.addPage();
        ctx.drawHistoriaClinica(m, { tituloExtra: `Consulta ${i + 1} de ${modelos.length}` });
      });

      ctx.drawFooters('Vethos AI — Historial clínico completo');
      doc.end();
    });
  }

  private async leerDoc(col: string, id?: string): Promise<Record<string, unknown>> {
    if (!id) return {};
    const snap = await this.firebase.firestore.collection(col).doc(id).get();
    return (snap.data() ?? {}) as Record<string, unknown>;
  }

  private render(m: ModeloPdf): Promise<Buffer> {
    return new Promise<Buffer>((resolve, reject) => {
      const doc = new PDFDocument({
        size: 'A4',
        margins: { top: 50, bottom: 70, left: 50, right: 50 },
        bufferPages: true,
      });
      const chunks: Buffer[] = [];
      doc.on('data', (c: Buffer) => chunks.push(c));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      const ctx = new PdfLayout(doc);
      ctx.drawHistoriaClinica(m);
      ctx.drawFooters('Vethos AI — Historia clínica veterinaria');
      doc.end();
    });
  }
}

/** Utilidades de layout premium para pdfkit (multipágina, tablas, secciones). */
class PdfLayout {
  private readonly pageWidth: number;
  private readonly contentWidth: number;
  private readonly left: number;
  private readonly bottomLimit: number;
  private y: number;

  constructor(private readonly doc: PDFKit.PDFDocument) {
    this.pageWidth = doc.page.width;
    this.left = doc.page.margins.left;
    this.contentWidth = this.pageWidth - doc.page.margins.left - doc.page.margins.right;
    this.bottomLimit = doc.page.height - doc.page.margins.bottom;
    this.y = doc.page.margins.top;
  }

  drawPortadaHistorial(cab: ModeloPdf | undefined, totalConsultas: number): void {
    this.drawHeaderBand(cab?.entidad ?? { nombre: ND, sede: ND, ciudad: ND, telefono: ND });
    this.y += 8;
    this.drawBlockTitle('Historial clínico completo');
    if (cab) {
      this.drawKeyValueTable([
        ['Paciente', cab.paciente.nombre],
        ['Código', cab.paciente.codigo],
        ['Propietario', cab.propietario.nombre],
        ['Consultas incluidas', String(totalConsultas)],
      ]);
    }
    this.y += 12;
  }

  drawHistoriaClinica(m: ModeloPdf, opts?: { tituloExtra?: string }): void {
    this.y = this.doc.page.margins.top;

    // 1 — Encabezado institucional
    this.drawHeaderBand(m.entidad);

    // 2 — Datos de la entidad
    this.drawSection('2. Datos de la entidad', () => {
      this.drawKeyValueTable([
        ['Entidad / clínica', m.entidad.nombre],
        ['Sede', m.entidad.sede],
        ['Ciudad', m.entidad.ciudad],
        ['Teléfono', m.entidad.telefono],
      ]);
    });

    // 3 — Número de historia clínica
    this.drawHcBanner(m.numeroHC, m.fechaConsulta, m.prioridad, opts?.tituloExtra);

    // 4 — Propietario
    this.drawSection('4. Datos del propietario', () => {
      this.drawKeyValueTable([
        ['Nombre', m.propietario.nombre],
        ['Teléfono', m.propietario.telefono],
        ['WhatsApp', m.propietario.whatsapp],
        ['Correo electrónico', m.propietario.email],
      ]);
    });

    // 5 — Paciente
    this.drawSection('5. Datos del paciente', () => {
      this.drawKeyValueTable([
        ['Código', m.paciente.codigo],
        ['Nombre', m.paciente.nombre],
        ['Especie', m.paciente.especie],
        ['Raza', m.paciente.raza],
        ['Sexo', m.paciente.sexo],
        ['Estado reproductivo', m.paciente.estadoReproductivo],
        ['Edad', m.paciente.edad],
        ['Color / señas', m.paciente.color],
        ['Microchip', m.paciente.chip],
      ]);
    });

    // 6 — Anamnesis
    this.drawSection('6. Anamnesis', () => {
      this.drawParagraph(m.anamnesis);
    });

    // 7 — Examen físico
    this.drawSection('7. Examen físico', () => {
      this.drawSubheading('Signos vitales y constantes');
      this.drawVitalesTable(m.examenFisico.vitales);
      this.y += 6;
      this.drawSubheading('Hallazgos del examen');
      this.drawParagraph(m.examenFisico.hallazgos);
    });

    // 8 — Revisión por sistemas
    this.drawSection('8. Revisión por sistemas', () => {
      this.drawParagraph(m.revisionSistemas);
    });

    // 9 — Nota SOAP
    this.drawSection('9. Nota clínica SOAP', () => {
      this.drawSoapBlock('Subjetivo (S)', m.soap.subjetivo);
      this.drawSoapBlock('Objetivo (O)', m.soap.objetivo);
      this.drawSoapBlock('Análisis (A)', m.soap.analisis);
      this.drawSoapBlock('Plan (P)', m.soap.plan);
    });

    // 10 — Diagnóstico
    this.drawSection('10. Diagnóstico', () => {
      this.drawParagraph(m.diagnostico);
    });

    // 11 — Exámenes complementarios
    this.drawSection('11. Exámenes complementarios', () => {
      this.drawParagraph(m.examenesComplementarios);
    });

    // 12 — Plan terapéutico
    this.drawSection('12. Plan terapéutico', () => {
      this.drawParagraph(m.planTerapeutico);
      if (m.medicamentos.length > 0) {
        this.y += 4;
        this.drawSubheading('Medicamentos prescritos');
        this.drawMedicamentosTable(m.medicamentos);
      }
    });

    // 13 — Evolución
    this.drawSection('13. Evolución', () => {
      this.drawParagraph(m.evolucion);
    });

    // 14 — Observaciones y anexos
    this.drawSection('14. Observaciones y anexos', () => {
      this.drawParagraph(m.observaciones);
    });

    // 15 — Firma profesional
    this.drawSection('15. Firma del profesional', () => {
      this.ensureSpace(50);
      this.doc
        .strokeColor(COLOR.text)
        .lineWidth(0.5)
        .moveTo(this.left, this.y + 28)
        .lineTo(this.left + 180, this.y + 28)
        .stroke();
      this.y += 34;
      this.doc.font('Helvetica-Bold').fontSize(10).fillColor(COLOR.text);
      this.doc.text(`Dr(a). ${m.vetNombre}`, this.left, this.y);
      this.y += 14;
      this.doc.font('Helvetica').fontSize(9).fillColor(COLOR.muted);
      this.doc.text(
        m.matricula !== ND ? `Matrícula profesional: ${m.matricula}` : 'Matrícula profesional: No documentado',
        this.left,
        this.y,
      );
      this.y += 12;
    });
  }

  drawFooters(tagline: string): void {
    const range = this.doc.bufferedPageRange();
    for (let i = range.start; i < range.start + range.count; i++) {
      this.doc.switchToPage(i);
      const footerY = this.doc.page.height - 45;
      this.doc
        .strokeColor(COLOR.border)
        .lineWidth(0.5)
        .moveTo(this.left, footerY)
        .lineTo(this.pageWidth - this.doc.page.margins.right, footerY)
        .stroke();
      this.doc.font('Helvetica-Oblique').fontSize(7).fillColor(COLOR.muted);
      this.doc.text(tagline, this.left, footerY + 8, { width: this.contentWidth * 0.55 });
      this.doc.text(`Impreso: ${formatFechaHora(new Date())}`, this.left, footerY + 18, {
        width: this.contentWidth * 0.55,
      });
      this.doc.text(
        `Página ${i - range.start + 1} de ${range.count}`,
        this.left,
        footerY + 8,
        { width: this.contentWidth, align: 'right' },
      );
    }
  }

  private drawHeaderBand(entidad: ModeloPdf['entidad']): void {
    const bandH = 52;
    this.doc.save();
    this.doc.rect(0, 0, this.pageWidth, bandH).fill(COLOR.brand);
    this.doc.fillColor(COLOR.white).font('Helvetica-Bold').fontSize(22);
    this.doc.text('Vethos AI', this.left, 16);
    this.doc.font('Helvetica').fontSize(9);
    this.doc.text('Historia clínica veterinaria', this.left, 38);
    this.doc.font('Helvetica-Bold').fontSize(11);
    this.doc.text(entidad.nombre, this.left, this.pageWidth > 400 ? 16 : 16, {
      width: this.contentWidth,
      align: 'right',
    });
    const sedeLine =
      entidad.sede !== ND || entidad.ciudad !== ND
        ? [entidad.sede !== ND ? entidad.sede : null, entidad.ciudad !== ND ? entidad.ciudad : null]
            .filter(Boolean)
            .join(' · ')
        : '';
    if (sedeLine) {
      this.doc.font('Helvetica').fontSize(8);
      this.doc.text(sedeLine, this.left, 32, { width: this.contentWidth, align: 'right' });
    }
    if (entidad.telefono !== ND) {
      this.doc.font('Helvetica').fontSize(8);
      this.doc.text(`Tel: ${entidad.telefono}`, this.left, 42, { width: this.contentWidth, align: 'right' });
    }
    this.doc.restore();
    this.y = bandH + 14;
  }

  private drawHcBanner(numeroHC: string, fecha: string, prioridad: string, extra?: string): void {
    this.ensureSpace(44);
    const h = 36;
    this.doc.save();
    this.doc.roundedRect(this.left, this.y, this.contentWidth, h, 4).fill(COLOR.brandLight);
    this.doc.fillColor(COLOR.brandDark).font('Helvetica-Bold').fontSize(9);
    this.doc.text('HISTORIA CLÍNICA N°', this.left + 12, this.y + 8);
    this.doc.font('Helvetica-Bold').fontSize(16);
    this.doc.text(numeroHC, this.left + 12, this.y + 18);
    this.doc.font('Helvetica').fontSize(8).fillColor(COLOR.muted);
    this.doc.text(`Fecha consulta: ${fecha}`, this.left, this.y + 8, {
      width: this.contentWidth - 12,
      align: 'right',
    });
    this.doc.text(`Prioridad: ${prioridad}`, this.left, this.y + 20, {
      width: this.contentWidth - 12,
      align: 'right',
    });
    if (extra) {
      this.doc.font('Helvetica-Bold').fontSize(8).fillColor(COLOR.brand);
      this.doc.text(extra, this.left, this.y + 28, { width: this.contentWidth - 12, align: 'right' });
    }
    this.doc.restore();
    this.y += h + 10;
  }

  private drawSection(title: string, render: () => void): void {
    this.ensureSpace(28);
    this.drawBlockTitle(title);
    render();
    this.y += 8;
  }

  private drawBlockTitle(title: string): void {
    this.ensureSpace(22);
    this.doc.save();
    this.doc.fillColor(COLOR.brand).font('Helvetica-Bold').fontSize(10);
    this.doc.text(title, this.left, this.y);
    this.doc
      .strokeColor(COLOR.brand)
      .lineWidth(1)
      .moveTo(this.left, this.y + 13)
      .lineTo(this.left + this.contentWidth, this.y + 13)
      .stroke();
    this.doc.restore();
    this.y += 20;
  }

  private drawSubheading(text: string): void {
    this.ensureSpace(16);
    this.doc.font('Helvetica-Bold').fontSize(9).fillColor(COLOR.text);
    this.doc.text(text, this.left, this.y);
    this.y += 14;
  }

  private drawKeyValueTable(rows: [string, string][]): void {
    const rowH = 18;
    const labelW = 130;
    this.ensureSpace(rows.length * rowH + 4);
    rows.forEach(([label, value], idx) => {
      const bg = idx % 2 === 0 ? '#F9FAFB' : COLOR.white;
      this.doc.save();
      this.doc.rect(this.left, this.y, this.contentWidth, rowH).fill(bg);
      this.doc.fillColor(COLOR.muted).font('Helvetica-Bold').fontSize(8);
      this.doc.text(label, this.left + 8, this.y + 5, { width: labelW - 8 });
      this.doc.fillColor(COLOR.text).font('Helvetica').fontSize(8);
      this.doc.text(value, this.left + labelW, this.y + 5, {
        width: this.contentWidth - labelW - 8,
      });
      this.doc.restore();
      this.y += rowH;
    });
    this.doc
      .strokeColor(COLOR.border)
      .lineWidth(0.5)
      .rect(this.left, this.y - rows.length * rowH, this.contentWidth, rows.length * rowH)
      .stroke();
  }

  private drawVitalesTable(vitales: VitalPdf[]): void {
    const cols = 3;
    const cellW = this.contentWidth / cols;
    const rowH = 20;
    const rows = Math.ceil(vitales.length / cols);
    this.ensureSpace(rows * rowH + 4);

    vitales.forEach((v, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = this.left + col * cellW;
      const y = this.y + row * rowH;
      this.doc.save();
      this.doc.rect(x, y, cellW, rowH).fill('#F9FAFB');
      this.doc.fillColor(COLOR.muted).font('Helvetica-Bold').fontSize(7);
      this.doc.text(v.label, x + 6, y + 4, { width: cellW - 12 });
      this.doc.fillColor(COLOR.text).font('Helvetica').fontSize(8);
      this.doc.text(v.value, x + 6, y + 11, { width: cellW - 12 });
      this.doc.restore();
    });
    this.y += rows * rowH;
    this.doc
      .strokeColor(COLOR.border)
      .lineWidth(0.5)
      .rect(this.left, this.y - rows * rowH, this.contentWidth, rows * rowH)
      .stroke();
  }

  private drawMedicamentosTable(meds: MedicamentoPdf[]): void {
    const headers = ['Medicamento', 'Dosis', 'Vía', 'Frecuencia', 'Duración'];
    const colWidths = [0.22, 0.16, 0.12, 0.18, 0.14].map((f) => f * this.contentWidth);
    const headerH = 18;
    const rowH = 16;

    this.ensureSpace(headerH + meds.length * rowH + 4);

    let x = this.left;
    this.doc.save();
    this.doc.rect(this.left, this.y, this.contentWidth, headerH).fill(COLOR.brand);
    this.doc.fillColor(COLOR.white).font('Helvetica-Bold').fontSize(7);
    headers.forEach((h, i) => {
      this.doc.text(h, x + 4, this.y + 5, { width: colWidths[i] - 8 });
      x += colWidths[i];
    });
    this.doc.restore();
    this.y += headerH;

    meds.forEach((m, idx) => {
      const values = [m.nombre, m.dosis, m.via, m.frecuencia, m.duracion];
      x = this.left;
      const bg = idx % 2 === 0 ? '#F9FAFB' : COLOR.white;
      this.doc.save();
      this.doc.rect(this.left, this.y, this.contentWidth, rowH).fill(bg);
      this.doc.fillColor(COLOR.text).font('Helvetica').fontSize(7);
      values.forEach((val, i) => {
        this.doc.text(val, x + 4, this.y + 4, { width: colWidths[i] - 8 });
        x += colWidths[i];
      });
      this.doc.restore();
      this.y += rowH;
    });

    this.doc
      .strokeColor(COLOR.border)
      .lineWidth(0.5)
      .rect(this.left, this.y - headerH - meds.length * rowH, this.contentWidth, headerH + meds.length * rowH)
      .stroke();
  }

  private drawSoapBlock(label: string, text: string): void {
    this.ensureSpace(24);
    this.doc.font('Helvetica-Bold').fontSize(8).fillColor(COLOR.brandDark);
    this.doc.text(label, this.left, this.y);
    this.y += 12;
    this.drawParagraph(text, 8);
    this.y += 4;
  }

  private drawParagraph(text: string, fontSize = 9): void {
    this.doc.font('Helvetica').fontSize(fontSize).fillColor(COLOR.text);
    const height = this.doc.heightOfString(text, { width: this.contentWidth, align: 'justify' });
    this.ensureSpace(height + 4);
    this.doc.text(text, this.left, this.y, { width: this.contentWidth, align: 'justify' });
    this.y += height + 4;
  }

  private ensureSpace(needed: number): void {
    if (this.y + needed <= this.bottomLimit) return;
    this.doc.addPage();
    this.y = this.doc.page.margins.top;
  }
}

function toDate(value: unknown): Date | null {
  if (value == null) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value === 'string' || typeof value === 'number') {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    if ('toDate' in obj && typeof obj.toDate === 'function') {
      try {
        const d = (obj.toDate as () => Date).call(value);
        if (d instanceof Date && !Number.isNaN(d.getTime())) return d;
      } catch {
        // Timestamp mal formado: intentar seconds/_seconds abajo.
      }
    }
    const seconds = obj._seconds ?? obj.seconds;
    if (typeof seconds === 'number') {
      const nanos = (obj._nanoseconds ?? obj.nanoseconds ?? 0) as number;
      const d = new Date(seconds * 1000 + nanos / 1e6);
      return Number.isNaN(d.getTime()) ? null : d;
    }
  }
  return null;
}

function formatFechaHora(value: unknown): string {
  const date = toDate(value);
  if (!date) return ND;
  return new Intl.DateTimeFormat('es-CO', {
    timeZone: FECHA_COLOMBIA,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
  }).format(date);
}

function calcEdad(fechaNacimiento: unknown, edadRaw: unknown): string {
  if (typeof edadRaw === 'string' && edadRaw.trim()) return edadRaw.trim();
  if (typeof fechaNacimiento !== 'string' || !fechaNacimiento.trim()) return ND;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(fechaNacimiento);
  const nacimiento = match
    ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    : new Date(fechaNacimiento);
  if (Number.isNaN(nacimiento.getTime())) return ND;
  const hoy = new Date();
  let anios = hoy.getFullYear() - nacimiento.getFullYear();
  const yaCumplio =
    hoy.getMonth() > nacimiento.getMonth() ||
    (hoy.getMonth() === nacimiento.getMonth() && hoy.getDate() >= nacimiento.getDate());
  if (!yaCumplio) anios -= 1;
  return `${Math.max(anios, 0)} años`;
}
