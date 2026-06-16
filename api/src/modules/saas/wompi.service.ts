import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { createHash } from 'crypto';
import * as admin from 'firebase-admin';
import { FirebaseService } from '../../common/firebase/firebase.service';
import { COLLECTIONS } from '../../common/firebase/collections';
import { NotificacionesService } from '../plataforma/notificaciones.service';
import { PlanesService } from './planes.service';
import { SuscripcionesService } from './suscripciones.service';
import { AuthUser } from '../../common/auth/auth-user.interface';

export interface WompiEvent {
  event: string;
  data: { transaction?: WompiTransaction };
  signature: { properties: string[]; checksum: string };
  timestamp: number;
}

export interface WompiTransaction {
  id: string;
  status: 'APPROVED' | 'DECLINED' | 'VOIDED' | 'PENDING' | 'ERROR';
  reference: string;
  amount_in_cents: number;
  currency: string;
}

export interface CheckoutInput {
  planId: string;
  ciclo?: 'mensual' | 'anual';
}

// Integracion con Wompi (Colombia). Dos caras:
//  - checkout: firma de integridad para abrir el widget/redirect de pago.
//  - webhook: validacion de la firma del evento + activacion idempotente de la suscripcion.
@Injectable()
export class WompiService {
  private readonly logger = new Logger(WompiService.name);

  constructor(
    private readonly firebase: FirebaseService,
    private readonly notificaciones: NotificacionesService,
    private readonly planes: PlanesService,
    private readonly subs: SuscripcionesService,
  ) {}

  private get eventsSecret(): string {
    return process.env.WOMPI_EVENTS_SECRET ?? '';
  }
  private get integritySecret(): string {
    // en Wompi el secreto de integridad suele ser el private key del comercio.
    return process.env.WOMPI_INTEGRITY_SECRET ?? process.env.WOMPI_PRIVATE_KEY ?? '';
  }
  private get publicKey(): string {
    return process.env.WOMPI_PUBLIC_KEY ?? '';
  }

  // Firma de integridad para el checkout: SHA256(reference + amount + currency + secret).
  generarIntegridad(reference: string, amountInCents: number, currency = 'COP'): string {
    const cadena = `${reference}${amountInCents}${currency}${this.integritySecret}`;
    return createHash('sha256').update(cadena).digest('hex');
  }

  crearCheckout(input: CheckoutInput): {
    reference: string;
    amountInCents: number;
    currency: string;
    publicKey: string;
    signature: string;
  } {
    throw new BadRequestException('Use crearCheckoutSeguro con usuario autenticado.');
  }

  /** Calcula monto, moneda y referencia server-side; no confia en el cliente. */
  async crearCheckoutSeguro(
    user: AuthUser,
    planId: string,
    ciclo: 'mensual' | 'anual' = 'mensual',
  ): Promise<{
    reference: string;
    amountInCents: number;
    currency: string;
    publicKey: string;
    signature: string;
    planId: string;
    subscriptionId: string;
  }> {
    const sub = await this.subs.obtenerDeUsuario(user);
    if (!sub) {
      throw new BadRequestException('No hay suscripcion asociada a tu cuenta.');
    }
    this.subs.assertAccesoSuscripcion(user, sub);

    const plan = await this.planes.obtener(planId);
    if (!plan.activo) {
      throw new BadRequestException('El plan seleccionado no esta activo.');
    }

    const currency = 'COP';
    const montoPesos = ciclo === 'anual' ? plan.precioAnualCOP : plan.precioMensualCOP;
    const amountInCents = montoPesos * 100;
    const reference = sub.id;

    return {
      reference,
      amountInCents,
      currency,
      publicKey: this.publicKey,
      signature: this.generarIntegridad(reference, amountInCents, currency),
      planId,
      subscriptionId: sub.id,
    };
  }

  // Lista los pagos/eventos registrados (para el backoffice del Super Admin).
  async listarPagos(limite = 200): Promise<Record<string, unknown>[]> {
    const snap = await this.firebase.firestore.collection(COLLECTIONS.pagos).limit(limite).get();
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) }));
  }

  // Valida la firma del webhook: checksum = SHA256(valores de properties + timestamp + secret).
  validarFirma(event: WompiEvent, secret = this.eventsSecret): boolean {
    if (!secret || !event?.signature?.checksum) return false;
    const valores = (event.signature.properties ?? []).map((p) => this.resolverProp(event, p));
    const cadena = `${valores.join('')}${event.timestamp}${secret}`;
    const calculado = createHash('sha256').update(cadena).digest('hex');
    return this.compararSeguro(calculado, event.signature.checksum);
  }

  // Procesa el webhook de forma IDEMPOTENTE: si la transaccion ya fue procesada, no
  // re-activa. Si esta APPROVED, marca el pago y activa la suscripcion referenciada.
  async procesarWebhook(event: WompiEvent): Promise<{ procesado: boolean; status?: string }> {
    if (!this.validarFirma(event)) {
      return { procesado: false };
    }
    const tx = event.data?.transaction;
    if (!tx) return { procesado: false };

    const pagoRef = this.firebase.firestore.collection(COLLECTIONS.pagos).doc(tx.id);

    const yaProcesado = await this.firebase.firestore.runTransaction(async (t) => {
      const snap = await t.get(pagoRef);
      if (snap.exists && (snap.data() ?? {}).procesado === true) {
        return true; // idempotencia: ya lo procesamos.
      }
      t.set(
        pagoRef,
        {
          transactionId: tx.id,
          status: tx.status,
          reference: tx.reference,
          amountInCents: tx.amount_in_cents,
          procesado: true,
          actualizadoEn: admin.firestore.FieldValue.serverTimestamp(),
        },
        { merge: true },
      );
      return false;
    });

    if (yaProcesado) {
      this.logger.log(`Webhook Wompi ${tx.id} ya procesado (idempotente).`);
      return { procesado: false, status: tx.status };
    }

    if (tx.status === 'APPROVED') {
      await this.activarPorReferencia(tx.reference);
    }
    return { procesado: true, status: tx.status };
  }

  // Activa la suscripcion cuya 'reference' coincide (ref = id de suscripcion o referencia guardada).
  private async activarPorReferencia(reference: string): Promise<void> {
    const subRef = this.firebase.firestore.collection(COLLECTIONS.suscripciones).doc(reference);
    const snap = await subRef.get();
    if (!snap.exists) return;
    await subRef.set({ estado: 'activa' }, { merge: true });
    this.logger.log(`Suscripcion ${reference} activada por pago Wompi.`);

    // notificar pago confirmado al titular (entidad -> admins; independiente -> el vet).
    const data = (snap.data() ?? {}) as { orgId?: string; veterinarioId?: string };
    if (data.orgId) {
      await this.notificaciones.notificarAdminsEntidad(
        data.orgId,
        'pago_confirmado',
        'Pago confirmado',
        'Tu pago fue confirmado y la suscripcion quedo activa.',
      );
    } else if (data.veterinarioId) {
      await this.notificaciones.crear({
        destinatarioUid: data.veterinarioId,
        tipo: 'pago_confirmado',
        titulo: 'Pago confirmado',
        cuerpo: 'Tu pago fue confirmado y la suscripcion quedo activa.',
      });
    }
  }

  private resolverProp(event: WompiEvent, path: string): string {
    // path tipo "transaction.status" -> navega event.data.
    const partes = path.split('.');
    let cursor: unknown = event.data;
    for (const p of partes) {
      cursor = (cursor as Record<string, unknown> | undefined)?.[p];
    }
    return cursor == null ? '' : String(cursor);
  }

  // comparacion en tiempo ~constante para no filtrar info por timing.
  private compararSeguro(a: string, b: string): boolean {
    if (a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return diff === 0;
  }
}
