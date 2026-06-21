import { currentFixture } from '../fixtures';
import type { AprobarConsultaResult } from '../../../src/features/consultas/data';
import type { Consulta } from '../../../src/types';

export const listarConsultasPorPaciente = async (
  _uid: string,
  pacienteId: string,
): Promise<Consulta[]> =>
  currentFixture().consultas.filter((consulta) => consulta.pacienteId === pacienteId);

export const listarTodasConsultas = async (): Promise<Consulta[]> => currentFixture().consultas;

export const obtenerConsulta = async (id: string): Promise<Consulta | null> =>
  currentFixture().consultas.find((consulta) => consulta.id === id) ?? null;

export const crearConsultaDoc = async (): Promise<string> => 'cons-visual-nueva';
export const actualizarConsultaDoc = async (): Promise<void> => undefined;
export const aprobarConsultaDoc = async (): Promise<AprobarConsultaResult> => ({ estado: 'aprobada' });
export const eliminarConsultaDoc = async (): Promise<void> => undefined;
