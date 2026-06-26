import { BadRequestException, Injectable } from '@nestjs/common';
import * as admin from 'firebase-admin';
import { FirebaseService } from '../../common/firebase/firebase.service';
import { COLLECTIONS, contadorHcDocId } from '../../common/firebase/collections';
import { ConsultasRepository } from './consultas.repository';
import { AuthUser } from '../../common/auth/auth-user.interface';
import { assertAcceso } from '../../common/auth/access';

export interface NumeroHcResult {
  numeroHC: string;
}

export interface AsignacionHcTransaccional {
  numeroHC: string;
  aplicar: () => void;
}

export function numeroHcValido(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const numero = value.trim();
  if (!numero) return null;
  if (/^s\s*\/?\s*n$/i.test(numero)) return null;
  return numero;
}

// Genera el numero de HC. El problema del diseño viejo: UN solo doc global
// (configuracion/contadorHC) con una transaccion -> todas las clinicas pelean por el
// mismo documento y Firestore aguanta ~1 escritura/seg por doc. Con 10k usuarios eso
// es contencion pura y errores de "too much contention".
//
// Fix: partimos el contador por clinica (configuracion/contadorHC_{orgId}). En un SaaS
// los usuarios estan repartidos en muchas clinicas, asi que la carga se distribuye y
// cada doc solo recibe la escritura de SU clinica. Mantenemos el formato HC000001 y la
// unicidad (la transaccion garantiza monotonia dentro de la clinica).
//
// Nota sobre sharding: para una UNICA clinica con picos brutales, se podria shardear el
// contador, pero eso rompe la numeracion monotonica/sin huecos que un HC necesita. Por eso
// elegimos particionar por tenant (escala donde de verdad importa) y no shardear el HC.
@Injectable()
export class HcService {
  constructor(
    private readonly firebase: FirebaseService,
    private readonly consultas: ConsultasRepository,
  ) {}

  async generarParaConsulta(consultaId: string, user: AuthUser): Promise<NumeroHcResult> {
    const consulta = await this.consultas.getById(consultaId);
    assertAcceso(user, consulta);

    if (consulta.estado !== 'aprobada') {
      throw new BadRequestException(
        'El numero HC se asigna exclusivamente al aprobar la consulta.',
      );
    }

    const existente = numeroHcValido(consulta.numeroHC);
    if (existente) {
      return { numeroHC: existente };
    }

    throw new BadRequestException(
      'La historia aprobada no tiene numero HC oficial; reintente la aprobacion para reparar el registro.',
    );
  }

  async prepararAsignacionEnTransaccion(
    tx: admin.firestore.Transaction,
    consultaRef: admin.firestore.DocumentReference,
    tenant: string,
    numeroActual?: unknown,
  ): Promise<AsignacionHcTransaccional> {
    const existente = numeroHcValido(numeroActual);
    if (existente) {
      return { numeroHC: existente, aplicar: () => undefined };
    }

    const contadorRef = this.firebase.firestore
      .collection(COLLECTIONS.configuracion)
      .doc(contadorHcDocId(tenant));
    const snap = await tx.get(contadorRef);
    const actual = snap.exists ? this.leerUltimo(snap) : 0;
    const nuevo = actual + 1;
    const numeroHC = this.formato(nuevo);

    return {
      numeroHC,
      aplicar: () => {
        tx.set(contadorRef, { ultimo: nuevo, orgId: tenant }, { merge: true });
        tx.set(consultaRef, { numeroHC }, { merge: true });
      },
    };
  }

  private leerUltimo(snap: admin.firestore.DocumentSnapshot): number {
    const v = (snap.data() ?? {}).ultimo;
    return typeof v === 'number' ? v : 0;
  }

  // formato historico: HC + 6 digitos con padding. No cambiar sin avisar al frontend/PDF.
  formato(n: number): string {
    return `HC${String(n).padStart(6, '0')}`;
  }
}
