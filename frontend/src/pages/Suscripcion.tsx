import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  miSuscripcion,
  crearCheckout,
  listarPlanes,
  type CicloFacturacion,
} from '../features/saas/api';
import { Card, Button, Badge, Skeleton } from '../components/ui/Primitives';
import { getErrorMessage } from '../lib/errors';

// Gestion de suscripcion + checkout Wompi (PDF 06). El backend calcula monto, referencia
// y firma de integridad; aqui solo enviamos planId + ciclo y abrimos el widget con la respuesta.
const Suscripcion: React.FC = () => {
  const sub = useQuery({ queryKey: ['suscripcion-me'], queryFn: miSuscripcion });
  const planes = useQuery({ queryKey: ['planes-checkout'], queryFn: listarPlanes });
  const [error, setError] = useState('');
  const [planId, setPlanId] = useState('');
  const [ciclo, setCiclo] = useState<CicloFacturacion>('mensual');
  const [checkout, setCheckout] = useState<Awaited<ReturnType<typeof crearCheckout>> | null>(null);
  const [pagando, setPagando] = useState(false);

  const activos = (planes.data ?? []).filter((p) => p.activo);
  const planSel = activos.find((p) => p.id === planId);

  const pagar = async () => {
    if (!planId) {
      setError('Selecciona un plan.');
      return;
    }
    setError('');
    setPagando(true);
    try {
      const data = await crearCheckout({ planId, ciclo });
      setCheckout(data);
    } catch (e) {
      setError(getErrorMessage(e, 'No se pudo iniciar el pago.'));
    } finally {
      setPagando(false);
    }
  };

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

        {planes.isLoading && <Skeleton height={40} />}
        {planes.isError && (
          <p role="alert" style={{ color: 'var(--danger)' }}>
            No se pudieron cargar los planes.
          </p>
        )}
        {!planes.isLoading && !planes.isError && activos.length === 0 && (
          <p style={{ color: 'var(--muted)' }}>No hay planes disponibles en este momento.</p>
        )}
        {activos.length > 0 && (
          <div style={{ display: 'grid', gap: 12, marginBottom: 12 }}>
            <label style={{ display: 'grid', gap: 6 }}>
              <span style={{ fontWeight: 600 }}>Plan</span>
              <select
                aria-label="Plan"
                value={planId}
                onChange={(e) => {
                  setPlanId(e.target.value);
                  setCheckout(null);
                }}
                style={{ padding: 8, border: '1px solid var(--border)', borderRadius: 8 }}
              >
                <option value="">Seleccionar plan…</option>
                {activos.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nombre} — ${p.precioMensualCOP.toLocaleString('es-CO')}/mes
                  </option>
                ))}
              </select>
            </label>
            <label style={{ display: 'grid', gap: 6 }}>
              <span style={{ fontWeight: 600 }}>Ciclo de facturación</span>
              <select
                aria-label="Ciclo de facturación"
                value={ciclo}
                onChange={(e) => {
                  setCiclo(e.target.value as CicloFacturacion);
                  setCheckout(null);
                }}
                style={{ padding: 8, border: '1px solid var(--border)', borderRadius: 8 }}
              >
                <option value="mensual">Mensual</option>
                <option value="anual">Anual</option>
              </select>
            </label>
            {planSel && (
              <p style={{ color: 'var(--muted)', fontSize: 13 }}>
                Precio de referencia ({ciclo}): $
                {(ciclo === 'anual' ? planSel.precioAnualCOP : planSel.precioMensualCOP).toLocaleString('es-CO')}{' '}
                COP — el monto final lo confirma el servidor al iniciar el pago.
              </p>
            )}
          </div>
        )}

        <Button onClick={pagar} disabled={pagando || !planId || activos.length === 0}>
          {pagando ? 'Preparando pago…' : 'Iniciar pago con Wompi'}
        </Button>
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
