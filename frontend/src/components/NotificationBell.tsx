import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { useNotificaciones } from '../features/notificaciones/hooks';
import { etiquetaNotificacion, rutaNotificacion } from '../features/notificaciones/routing';
import { Card } from './ui/Primitives';

// Centro de notificaciones in-app: campana con contador de no leidas + panel.
const NotificationBell: React.FC = () => {
  const [abierto, setAbierto] = useState(false);
  const navigate = useNavigate();
  const { data, noLeidas, marcarLeida, marcarTodas } = useNotificaciones();

  const abrirNotificacion = (n: NonNullable<typeof data>[number]) => {
    const ruta = rutaNotificacion(n);
    if (!n.leida) marcarLeida.mutate(n.id);
    if (ruta) {
      setAbierto(false);
      navigate(ruta);
    }
  };

  return (
    <div className="shrink-0" style={{ position: 'relative' }}>
      <button
        aria-label={`Notificaciones (${noLeidas} sin leer)`}
        onClick={() => setAbierto((v) => !v)}
        style={{ position: 'relative', background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text)' }}
      >
        <Bell className="h-5 w-5" />
        {noLeidas > 0 && (
          <span
            style={{
              position: 'absolute',
              top: -4,
              right: -4,
              background: 'var(--danger)',
              color: '#fff',
              borderRadius: 999,
              fontSize: 10,
              padding: '0 5px',
            }}
          >
            {noLeidas}
          </span>
        )}
      </button>
      {abierto && (
        <div
          data-testid="notification-panel"
          style={{ position: 'absolute', right: 0, top: 32, width: 320, maxWidth: 'calc(100vw - 2rem)', zIndex: 50 }}
        >
          <Card>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginBottom: 8 }}>
              <div style={{ fontWeight: 700 }}>Notificaciones</div>
              {noLeidas > 0 && (
                <button
                  type="button"
                  onClick={() => marcarTodas.mutate()}
                  disabled={marcarTodas.isPending}
                  style={{ border: 'none', background: 'transparent', color: 'var(--accent)', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
                >
                  Marcar todas
                </button>
              )}
            </div>
            {(data ?? []).length === 0 ? (
              <div style={{ color: 'var(--muted)', fontSize: 14 }}>Sin notificaciones.</div>
            ) : (
              <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 8 }}>
                {(data ?? []).map((n) => (
                  <li
                    key={n.id}
                    onClick={() => abrirNotificacion(n)}
                    style={{
                      padding: 8,
                      borderRadius: 8,
                      cursor: 'pointer',
                      background: n.leida ? 'transparent' : 'var(--surface-2)',
                    }}
                  >
                    <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase' }}>
                      {etiquetaNotificacion(n.tipo, n.resourceType)}
                    </div>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{n.titulo}</div>
                    <div style={{ fontSize: 12, color: 'var(--muted)' }}>{n.cuerpo}</div>
                    {!rutaNotificacion(n) && (
                      <div style={{ marginTop: 4, fontSize: 11, color: 'var(--muted)' }}>
                        Recurso no disponible
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
            <Link
              to="/notificaciones"
              onClick={() => setAbierto(false)}
              style={{ display: 'inline-flex', marginTop: 10, color: 'var(--accent)', fontSize: 12, fontWeight: 700 }}
            >
              Ver centro de notificaciones
            </Link>
          </Card>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
export { NotificationBell };
