import { createHash } from 'crypto';
import { WompiService, WompiEvent, WompiTransaction } from '../../src/modules/saas/wompi.service';
import { fakeFirebase } from './saas.fakes';

const SECRET = 'test_events_secret';
const fakeNotis = () =>
  ({ crear: jest.fn().mockResolvedValue({ id: 'n' }), notificarAdminsEntidad: jest.fn().mockResolvedValue(undefined) }) as never;

function firmar(event: Omit<WompiEvent, 'signature'>, props: string[]): WompiEvent {
  const tx = event.data.transaction as WompiTransaction;
  const resolver = (p: string): string => {
    const map: Record<string, unknown> = {
      'transaction.id': tx.id,
      'transaction.status': tx.status,
      'transaction.amount_in_cents': tx.amount_in_cents,
    };
    return String(map[p] ?? '');
  };
  const cadena = `${props.map(resolver).join('')}${event.timestamp}${SECRET}`;
  const checksum = createHash('sha256').update(cadena).digest('hex');
  return { ...event, signature: { properties: props, checksum } };
}

function evento(status: WompiTransaction['status'], reference = 'sub-1'): WompiEvent {
  const base = {
    event: 'transaction.updated',
    data: { transaction: { id: 'txn_1', status, reference, amount_in_cents: 99000, currency: 'COP' } },
    timestamp: 1736900000,
  };
  return firmar(base, ['transaction.id', 'transaction.status', 'transaction.amount_in_cents']);
}

describe('WompiService', () => {
  const OLD = process.env;
  beforeEach(() => {
    process.env = { ...OLD, WOMPI_EVENTS_SECRET: SECRET, WOMPI_PRIVATE_KEY: 'priv' };
  });
  afterEach(() => {
    process.env = OLD;
  });

  it('valida una firma correcta', () => {
    const { fb } = fakeFirebase();
    const svc = new WompiService(fb, fakeNotis());
    expect(svc.validarFirma(evento('APPROVED'))).toBe(true);
  });

  it('rechaza una firma manipulada', () => {
    const { fb } = fakeFirebase();
    const svc = new WompiService(fb, fakeNotis());
    const ev = evento('APPROVED');
    ev.signature.checksum = 'deadbeef';
    expect(svc.validarFirma(ev)).toBe(false);
  });

  it('webhook con firma invalida no procesa', async () => {
    const { fb } = fakeFirebase();
    const svc = new WompiService(fb, fakeNotis());
    const ev = evento('APPROVED');
    ev.signature.checksum = 'malo';
    const res = await svc.procesarWebhook(ev);
    expect(res.procesado).toBe(false);
  });

  it('APPROVED valido activa la suscripcion y es idempotente', async () => {
    const { fb, fs } = fakeFirebase();
    fs.store.set('suscripciones/sub-1', { estado: 'vencida', orgId: 'orgA' });
    const svc = new WompiService(fb, fakeNotis());

    const r1 = await svc.procesarWebhook(evento('APPROVED', 'sub-1'));
    expect(r1.procesado).toBe(true);
    expect(fs.store.get('suscripciones/sub-1')).toMatchObject({ estado: 'activa' });

    // segundo envio del MISMO evento: idempotente (no re-procesa).
    const r2 = await svc.procesarWebhook(evento('APPROVED', 'sub-1'));
    expect(r2.procesado).toBe(false);
  });

  it('genera firma de integridad para el checkout', () => {
    const { fb } = fakeFirebase();
    const svc = new WompiService(fb, fakeNotis());
    const out = svc.crearCheckout({ reference: 'ref-1', amountInCents: 99000 });
    const esperado = createHash('sha256').update('ref-199000COPpriv').digest('hex');
    expect(out.signature).toBe(esperado);
    expect(out.currency).toBe('COP');
  });
});
