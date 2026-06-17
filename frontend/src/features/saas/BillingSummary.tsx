import React from 'react';
import { ReceiptText } from 'lucide-react';
import { Badge, Card, EmptyState, Skeleton } from '../../components/ui/Primitives';
import type { PagoLigero } from './api';
import { estadoCuentaVisual, formatBusinessDate, formatCOPFromCents } from './business';

interface BillingSummaryProps {
  pagos?: PagoLigero[];
  isLoading?: boolean;
  estadoSuscripcion?: string | null;
}

function estadoPagoLabel(status: string | null | undefined): string {
  switch ((status ?? '').toLowerCase()) {
    case 'approved':
    case 'aprobado':
    case 'paid':
      return 'Pagado';
    case 'pending':
    case 'pendiente':
      return 'Pendiente';
    case 'declined':
    case 'rechazado':
    case 'failed':
      return 'Rechazado';
    default:
      return status ?? 'Sin estado';
  }
}

function estadoPagoBadge(status: string | null | undefined): string {
  switch ((status ?? '').toLowerCase()) {
    case 'approved':
    case 'aprobado':
    case 'paid':
      return 'activa';
    case 'pending':
    case 'pendiente':
      return 'por_vencer';
    case 'declined':
    case 'rechazado':
    case 'failed':
      return 'vencida';
    default:
      return 'neutral';
  }
}

const BillingSummary: React.FC<BillingSummaryProps> = ({
  pagos = [],
  isLoading = false,
  estadoSuscripcion,
}) => {
  const estadoCuenta = estadoCuentaVisual(estadoSuscripcion);

  return (
    <Card>
      <section aria-label="Estado de cuenta y pagos" className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 ring-1 ring-slate-200">
              <ReceiptText className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-slate-900">Estado de cuenta y pagos</h2>
              <p className="mt-1 text-sm text-slate-500">
                {estadoCuenta.detalle} Los pagos se muestran solo cuando existen registros disponibles.
              </p>
            </div>
          </div>
          <Badge estado={estadoCuenta.badgeEstado}>{estadoCuenta.label}</Badge>
        </div>

        {isLoading && <Skeleton height={48} />}
        {!isLoading && pagos.length === 0 && (
          <EmptyState
            titulo="Sin pagos recientes"
            mensaje="No hay pagos recientes para mostrar. Cuando haya pagos confirmados o pendientes, apareceran aqui con su estado y referencia."
          />
        )}
        {!isLoading && pagos.length > 0 && (
          <ul className="divide-y divide-slate-100">
            {pagos.slice(0, 5).map((pago, index) => {
              const fecha = formatBusinessDate(pago.createdAt ?? pago.creadoEn);
              const id = pago.reference ?? pago.transactionId ?? pago.id ?? `pago-${index + 1}`;
              return (
                <li key={id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="break-all text-sm font-bold text-slate-800">{id}</p>
                    <p className="text-xs text-slate-500">{fecha ?? 'Fecha no disponible'}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-sm font-semibold text-slate-700">
                      {formatCOPFromCents(pago.amountInCents)}
                    </span>
                    <Badge estado={estadoPagoBadge(pago.status)}>{estadoPagoLabel(pago.status)}</Badge>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </Card>
  );
};

export default BillingSummary;
export { BillingSummary };
