import {
  collection,
  query,
  where,
  getDocs,
  doc,
  getDoc,
  addDoc,
  updateDoc,
  orderBy,
} from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { toDate } from '../../lib/mappers';
import { AppError } from '../../lib/errors';
import type { Paciente } from '../../types';

// Acceso a datos de pacientes (Firestore). Separado de los hooks para que la logica
// de UI (estado, loading) no este pegada a las queries. Cuando exista API de pacientes
// se mete el switch por flag aca, igual que en consultas/api.ts.

const mapPaciente = (id: string, data: Record<string, unknown>): Paciente =>
  ({ id, ...data, creadoEn: toDate(data.creadoEn) }) as Paciente;

export const listarPacientes = async (uid: string): Promise<Paciente[]> => {
  const q = query(
    collection(db, 'pacientes'),
    where('veterinarioId', '==', uid),
    orderBy('creadoEn', 'desc')
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => mapPaciente(d.id, d.data()));
};

export const obtenerPaciente = async (id: string, uid: string): Promise<Paciente | null> => {
  const snap = await getDoc(doc(db, 'pacientes', id));
  if (!snap.exists()) return null;
  const data = snap.data();
  // check client-side (las reglas server-side son la barrera real)
  if (data.veterinarioId !== uid) {
    throw new AppError('No tienes permiso para ver este paciente.', 'pacientes/forbidden');
  }
  return mapPaciente(snap.id, data);
};

export const crearPaciente = async (
  uid: string,
  nuevoPaciente: Omit<Paciente, 'veterinarioId' | 'creadoEn'>
): Promise<Paciente> => {
  const pacienteDoc: Omit<Paciente, 'id'> = {
    ...nuevoPaciente,
    veterinarioId: uid,
    creadoEn: new Date(),
  };
  const ref = await addDoc(collection(db, 'pacientes'), pacienteDoc);
  return { id: ref.id, ...pacienteDoc };
};

export const actualizarPacienteDoc = async (
  id: string,
  campos: Partial<Paciente>
): Promise<void> => {
  await updateDoc(doc(db, 'pacientes', id), campos);
};
