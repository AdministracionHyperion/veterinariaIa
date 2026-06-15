import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { miSuscripcion, crearCheckout } from '../features/saas/api';
import { Card, Button, Badge } from '../components/ui/Primitives';
import { getErrorMessage } from '../lib/errors';

// Gestion de suscripcion + checkout Wompi (PDF 06). El backend devuelve la firma de
// integridad; aqui abrimos el widget/redirect de Wompi con esos datos.
const Suscripcion: React.FC = () => {
  const sub = useQuery({ queryKey: ['suscripcion-me'], queryFn: miSuscripcion });
  const [error, setError] = useState('');
  const [checkout, setCheckout] = useState<Awaited<ReturnType<typeof crearCheckout>> | null>(null);

  const pagar = async () => {
    setError('');
    try {
      const data = await crearCheckout(`sub-${Date.now()}`, 4900000); // ej. plan pro anual COP
      setCheckout(data);
    } catch (e) {
      setError(getErrorMessage(e, 'No se pudo iniciar el pago.'));
    }
  };

  useEffect(() => {
    // Si Wompi widget script estuviera cargado, aqui se abriria con checkout.signature.
  }, [checkout]);

  const s = (sub.data ?? {}) as { suscripcion?: { estado?: string }; asientos?: { usados: number; max: number } };

  return (
    <div style={{ display: 'grid', gap: 16, maxWidth: 640, margin: '0 auto' }}>
      <h1 style={{ fontSize: 26, fontWeight: 800, color: 'var(--text)' }}>Suscripción</h1>
      <Card>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span>Estado</span>
          <Badge estado={s.suscripcion?.estado}>{s.suscripcion?.estado ?? 'sin suscripción'}</Badge>
        </div>
        {s.asientos && (
          <div style={{ marginTop: 8, color: 'var(--muted)' }}>
            Asientos: {s.asientos.usados}/{s.asientos.max}
          </div>
        )}
      </Card>

      <Card>
        <h2 style={{ fontWeight: 700, marginBottom: 8 }}>Pagar / cambiar plan</h2>
        <p style={{ color: 'var(--muted)', marginBottom: 12 }}>
          Procesamos pagos con Wompi (Colombia). Al confirmar el pago, tu suscripción se activa
          automáticamente (webhook con validación de firma).
        </p>
        <Button onClick={pagar}>Iniciar pago con Wompi</Button>
        {error && <p role="alert" style={{ color: 'var(--danger)', marginTop: 8 }}>{error}</p>}
        {checkout && (
          <div style={{ marginTop: 12, fontSize: 13 }}>
            <p>Checkout listo (referencia <code>{checkout.reference}</code>).</p>
            <p style={{ color: 'var(--muted)' }}>
              Firma de integridad generada server-side. En producción se abre el widget de Wompi
              con esta referencia y firma.
            </p>
          </div>
        )}
      </Card>
    </div>
  );
};

export default Suscripcion;
export { Suscripcion };
