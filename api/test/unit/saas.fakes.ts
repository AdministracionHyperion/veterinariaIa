// Fake Firestore reutilizable para los tests de saas (consumo, wompi, suscripciones).
import { FirebaseService } from '../../src/common/firebase/firebase.service';

interface Ref {
  path: string;
  get: () => Promise<{ exists: boolean; data: () => Record<string, unknown> | undefined }>;
  set: (data: Record<string, unknown>, opts?: { merge?: boolean }) => Promise<void>;
  delete?: () => Promise<void>;
  id: string;
}

export class FakeFirestore {
  store = new Map<string, Record<string, unknown>>();

  private seq = 0;

  collection(name: string) {
    const self = this;
    const q = self.query(name);
    return {
      doc: (id?: string): Ref => {
        const realId = id ?? `auto_${++self.seq}`;
        return self.makeRef(`${name}/${realId}`, realId);
      },
      where: q.where,
      limit: q.limit,
      get: q.get,
    };
  }

  private query(name: string) {
    const self = this;
    const prefix = `${name}/`;
    const filtros: Array<[string, unknown]> = [];
    const q = {
      where: (campo: string, _op: string, val: unknown) => {
        filtros.push([campo, val]);
        return q;
      },
      limit: () => q,
      get: async () => {
        const docs = [...self.store.entries()]
          .filter(([k]) => k.startsWith(prefix))
          .map(([k, v]) => ({ id: k.slice(prefix.length), data: () => v, ...v }))
          .filter((d) => filtros.every(([c, val]) => (d as Record<string, unknown>)[c] === val));
        return { empty: docs.length === 0, size: docs.length, docs };
      },
    };
    return q;
  }

  makeRef(path: string, id: string): Ref {
    const self = this;
    return {
      path,
      id,
      get: async () => ({ exists: self.store.has(path), data: () => self.store.get(path) }),
      set: async (data, opts) => {
        const prev = opts?.merge ? (self.store.get(path) ?? {}) : {};
        self.store.set(path, { ...prev, ...data });
      },
      delete: async () => {
        self.store.delete(path);
      },
    };
  }

  async runTransaction<T>(fn: (tx: TxLike) => Promise<T>): Promise<T> {
    const self = this;
    const tx: TxLike = {
      get: (ref: Ref) =>
        Promise.resolve({ exists: self.store.has(ref.path), data: () => self.store.get(ref.path) }),
      set: (ref: Ref, data: Record<string, unknown>, opts?: { merge?: boolean }) => {
        const prev = opts?.merge ? (self.store.get(ref.path) ?? {}) : {};
        self.store.set(ref.path, { ...prev, ...data });
      },
    };
    return fn(tx);
  }
}

interface TxLike {
  get: (ref: Ref) => Promise<{ exists: boolean; data: () => Record<string, unknown> | undefined }>;
  set: (ref: Ref, data: Record<string, unknown>, opts?: { merge?: boolean }) => void;
}

export function fakeFirebase(): { fb: FirebaseService; fs: FakeFirestore } {
  const fs = new FakeFirestore();
  return { fb: { firestore: fs } as unknown as FirebaseService, fs };
}
