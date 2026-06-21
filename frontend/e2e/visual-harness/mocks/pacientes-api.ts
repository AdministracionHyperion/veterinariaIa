import { currentFixture } from '../fixtures';
import type { Paciente } from '../../../src/types';

export const listarPacientes = async (): Promise<Paciente[]> => currentFixture().pacientes;

export const obtenerPaciente = async (id: string): Promise<Paciente | null> =>
  currentFixture().pacientes.find((paciente) => paciente.id === id) ?? null;

export const crearPaciente = async (
  _uid: string,
  nuevoPaciente: Omit<Paciente, 'veterinarioId' | 'creadoEn'>,
): Promise<Paciente> => ({
  id: 'pac-visual-nuevo',
  ...nuevoPaciente,
  veterinarioId: currentFixture().authUser.uid,
  creadoEn: new Date('2026-06-21T14:30:00.000Z'),
});

export const actualizarPacienteDoc = async (): Promise<void> => undefined;
export const eliminarPaciente = async (): Promise<void> => undefined;
