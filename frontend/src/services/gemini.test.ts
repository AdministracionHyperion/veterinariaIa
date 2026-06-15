import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import axios from 'axios';
import {
  parseGeminiJSON,
  normalizeResultadoSOAP,
  buildFallbackResultado,
  generateSOAP,
} from './gemini';

// Mock de axios: gemini.ts solo usa axios.post
vi.mock('axios', () => ({ default: { post: vi.fn() } }));
const mockedPost = vi.mocked(axios.post);

// Helper para armar la respuesta que devuelve la API de Gemini
const geminiResponse = (text: string) => ({
  data: { candidates: [{ content: { parts: [{ text }] } }] },
});

const SOAP_LIMPIO = JSON.stringify({
  motivo: 'Control de rutina',
  prioridad: 'rutina',
  signosVitales: { peso: 12, temperatura: 38.5 },
  subjetivo: 'Dueño reporta buen estado',
  objetivo: 'Examen normal',
  analisis: 'Paciente sano',
  plan: 'Continuar dieta',
  medicamentosSugeridos: [
    { nombre: 'Amoxicilina', dosis: '10mg', via: 'oral', frecuencia: 'c/12h', duracion: '7d', indicacion: 'profilaxis' },
  ],
});

describe('parseGeminiJSON (caracterizacion del parsing actual)', () => {
  it('parsea JSON limpio', () => {
    expect(parseGeminiJSON(SOAP_LIMPIO)).toMatchObject({ motivo: 'Control de rutina' });
  });

  it('parsea JSON envuelto en backticks ```json', () => {
    const conBackticks = '```json\n' + SOAP_LIMPIO + '\n```';
    expect(parseGeminiJSON(conBackticks)).toMatchObject({ prioridad: 'rutina' });
  });

  it('parsea JSON con texto alrededor', () => {
    const conTexto = `Claro, aquí está el resultado:\n${SOAP_LIMPIO}\nEspero que sirva.`;
    expect(parseGeminiJSON(conTexto)).toMatchObject({ analisis: 'Paciente sano' });
  });

  it('devuelve null si no hay JSON parseable', () => {
    expect(parseGeminiJSON('no hay json aca')).toBeNull();
    expect(parseGeminiJSON('')).toBeNull();
  });
});

describe('normalizeResultadoSOAP', () => {
  it('mapea campos y marca generadoPorIA', () => {
    const r = normalizeResultadoSOAP(JSON.parse(SOAP_LIMPIO), true);
    expect(r.generadoPorIA).toBe(true);
    expect(r.signosVitales.peso).toBe(12);
    expect(r.medicamentosSugeridos).toHaveLength(1);
    expect(r.prioridad).toBe('rutina');
  });

  it('normaliza prioridad invalida a rutina y rellena faltantes', () => {
    const r = normalizeResultadoSOAP({ prioridad: 'inventada', motivo: 'x' }, true);
    expect(r.prioridad).toBe('rutina');
    expect(r.subjetivo).toBe('');
    expect(r.medicamentosSugeridos).toEqual([]);
  });

  it('toma talla desde altura (campo legacy de la IA)', () => {
    const r = normalizeResultadoSOAP({ signosVitales: { altura: 40 } }, true);
    expect(r.signosVitales.talla).toBe(40);
  });
});

describe('buildFallbackResultado', () => {
  it('mete la transcripcion en subjetivo y marca generadoPorIA:false', () => {
    const r = buildFallbackResultado('el perro vomito tres veces');
    expect(r.generadoPorIA).toBe(false);
    expect(r.subjetivo).toBe('el perro vomito tres veces');
    expect(r.motivo).toBe('Consulta registrada (no estructurada)');
  });
});

describe('generateSOAP (con axios mockeado)', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_GEMINI_API_KEY', 'test-key');
    mockedPost.mockReset();
  });
  afterEach(() => vi.unstubAllEnvs());

  it('JSON limpio -> resultado estructurado', async () => {
    mockedPost.mockResolvedValueOnce(geminiResponse(SOAP_LIMPIO));
    const r = await generateSOAP('transcripcion');
    expect(r.generadoPorIA).toBe(true);
    expect(r).toMatchSnapshot();
  });

  it('JSON con backticks -> resultado estructurado', async () => {
    mockedPost.mockResolvedValueOnce(geminiResponse('```json\n' + SOAP_LIMPIO + '\n```'));
    const r = await generateSOAP('transcripcion');
    expect(r.motivo).toBe('Control de rutina');
    expect(r.generadoPorIA).toBe(true);
  });

  it('JSON con texto alrededor -> resultado estructurado', async () => {
    mockedPost.mockResolvedValueOnce(geminiResponse(`Resultado:\n${SOAP_LIMPIO}`));
    const r = await generateSOAP('transcripcion');
    expect(r.analisis).toBe('Paciente sano');
  });

  it('primer intento ilegible -> reintenta con prompt simple', async () => {
    mockedPost
      .mockResolvedValueOnce(geminiResponse('texto sin json'))
      .mockResolvedValueOnce(geminiResponse(SOAP_LIMPIO));
    const r = await generateSOAP('transcripcion');
    expect(mockedPost).toHaveBeenCalledTimes(2);
    expect(r.generadoPorIA).toBe(true);
  });

  it('todo falla (axios throw) -> fallback marcado', async () => {
    mockedPost.mockRejectedValue(new Error('network down'));
    const r = await generateSOAP('mi transcripcion cruda');
    expect(r.generadoPorIA).toBe(false);
    expect(r.subjetivo).toBe('mi transcripcion cruda');
  });

  it('ambos intentos ilegibles -> fallback marcado', async () => {
    mockedPost
      .mockResolvedValueOnce(geminiResponse('basura'))
      .mockResolvedValueOnce(geminiResponse('mas basura'));
    const r = await generateSOAP('cruda');
    expect(r.generadoPorIA).toBe(false);
    expect(r.subjetivo).toBe('cruda');
  });
});
