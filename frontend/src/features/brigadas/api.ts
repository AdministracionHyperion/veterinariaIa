import {
  collection,
  query,
  where,
  getDocs,
  doc,
  getDoc,
  addDoc,
  updateDoc,
} from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { toDate } from '../../lib/mappers';
import { AppError } from '../../lib/errors';
import type { Brigada } from '../../types';

const mapBrigada = (id: string, data: Record<string, unknown>): Brigada =>
  ({ id, ...data, creadoEn: toDate(data.creadoEn) }) as Brigada;

export const listarBrigadas = async (uid: string): Promise<Brigada[]> => {
  const q = query(collection(db, 'brigadas'), where('veterinarioIds', 'array-contains', uid));
  const snap = await getDocs(q);
  const list = snap.docs.map((d) => mapBrigada(d.id, d.data()));
  // ordenamos por fecha desc en cliente (la query no puede ordenar + array-contains
  // sin indice compuesto). Aceptable: una brigada por vet no son miles.
  list.sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
  return list;
};

export const obtenerBrigada = async (id: string, uid: string): Promise<Brigada | null> => {
  const snap = await getDoc(doc(db, 'brigadas', id));
  if (!snap.exists()) return null;
  const data = snap.data();
  const vIds: string[] = data.veterinarioIds || [];
  if (!vIds.includes(uid)) {
    throw new AppError('No tienes permiso para ver esta brigada.', 'brigadas/forbidden');
  }
  return mapBrigada(snap.id, data);
};

export const crearBrigada = async (
  uid: string,
  nuevaBrigada: Omit<Brigada, 'creadoEn'>
): Promise<Brigada> => {
  const vIds = nuevaBrigada.veterinarioIds || [];
  if (!vIds.includes(uid)) vIds.push(uid);
  const brigadaDoc: Omit<Brigada, 'id'> = {
    ...nuevaBrigada,
    veterinarioIds: vIds,
    creadoEn: new Date(),
  };
  const ref = await addDoc(collection(db, 'brigadas'), brigadaDoc);
  return { id: ref.id, ...brigadaDoc };
};

export const actualizarBrigadaDoc = async (
  id: string,
  campos: Partial<Brigada>
): Promise<void> => {
  await updateDoc(doc(db, 'brigadas', id), campos);
};
