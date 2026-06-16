/**
 * Genera un PDF de prueba local con datos realistas (sin Firebase).
 * Uso: node api/scripts/generate-sample-pdf.mjs
 */
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const __dirname = dirname(fileURLToPath(import.meta.url));

// Compilar TS al vuelo no es viable; importamos el servicio vía dist o usamos ts-node.
// Este script usa el build compilado si existe; si no, instruye al usuario.
async function main() {
  const outDir = join(__dirname, '..', '..', 'tmp');
  mkdirSync(outDir, { recursive: true });
  const outPath = join(outDir, 'HC_sample_redesign.pdf');

  try {
    const { PdfService } = require('../dist/modules/consultas/pdf.service');
    const svc = new PdfService({}, {}, {}, {});

    const modelo = svc.construirModelo(
      {
        numeroHC: 'HC-2024-0042',
        motivo: 'Vómito y anorexia de 48 horas',
        prioridad: 'urgente',
        fechaHora: new Date('2024-11-20T10:00:00.000Z'),
        signosVitales: {
          peso: 8.5,
          talla: 32,
          temperatura: 39.2,
          frecuenciaCardiaca: 110,
          frecuenciaRespiratoria: 28,
          condicionCorporal: 4,
          mucosas: 'Pálidas, TRC 3 s',
          deshidratacion: 'Leve (5%)',
        },
        soap: {
          subjetivo:
            'Propietario refiere vómito en 4 ocasiones en las últimas 48 h, anorexia completa y letargia. No diarrea. Vacunas al día.',
          objetivo:
            'Paciente alerta pero decaído. Mucosas pálidas. Abdomen tenso en cuadrante craneal. Auscultación cardiopulmonar sin soplos.',
          analisis: 'Gastroenteritis aguda vs. cuerpo extraño. Deshidratación leve.',
          plan: 'Fluidoterapia SC, dieta blanda, omeprazol 1 mg/kg c/24h por 5 días. Control en 48 h.',
          medicamentosSugeridos: [
            {
              nombre: 'Omeprazol',
              dosis: '8.5 mg',
              via: 'VO',
              frecuencia: 'c/24h',
              duracion: '5 días',
              indicacion: 'Protección gástrica',
            },
          ],
        },
        transcripcion: 'El perro vomitó cuatro veces ayer y hoy no quiere comer nada.',
      },
      {
        codigo: 'PAC-000256',
        nombre: 'Max',
        especie: 'Canino',
        raza: 'Golden Retriever',
        sexo: 'macho',
        estadoReproductivo: 'castrado',
        fechaNacimiento: '2019-05-10',
        color: 'Dorado',
        chip: '985112000000042',
        propietario: {
          nombre: 'María González',
          telefono: '+57 300 555 1234',
          email: 'maria@email.com',
          whatsapp: '+57 300 555 1234',
        },
      },
      {
        nombre: 'Dra. Carolina Ruiz',
        veterinaria: 'Vethosia Clínica Veterinaria',
        sede: 'Sede Chapinero',
        ciudad: 'Bogotá D.C.',
        telefono: '+57 601 555 0100',
        matriculaProfesional: 'MVZ-45678',
      },
      { nombre: 'Vethosia Clínica Veterinaria', ciudad: 'Bogotá D.C.' },
    );

    const buffer = await svc['render'](modelo);
    writeFileSync(outPath, buffer);
    console.log(`PDF generado: ${outPath} (${buffer.length} bytes)`);
  } catch (err) {
    console.error('Ejecuta primero: cd api && npm run build');
    console.error(err);
    process.exit(1);
  }
}

main();
