import React, { useState } from 'react';
import { Bell } from 'lucide-react';
import { useNotificaciones } from '../features/notificaciones/hooks';
import { Card } from './ui/Primitives';

// Centro de notificaciones in-app: campana con contador de no leidas + panel.
const NotificationBell: React.FC = () => {
  const [abierto, setAbierto] = useState(false);
  const { data, noLeidas, marcarLeida } = useNotificaciones();

  return (
    <div style={{ position: 'relative' }}>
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
        <div style={{ position: 'absolute', right: 0, top: 32, width: 320, zIndex: 50 }}>
          <Card>
            <div style={{ fontWeight: 700, marginBottom: 8 }}>Notificaciones</div>
            {(data ?? []).length === 0 ? (
              <div style={{ color: 'var(--muted)', fontSize: 14 }}>Sin notificaciones.</div>
            ) : (
              <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 8 }}>
                {(data ?? []).map((n) => (
                  <li
                    key={n.id}
                    onClick={() => !n.leida && marcarLeida.mutate(n.id)}
                    style={{
                      padding: 8,
                      borderRadius: 8,
                      cursor: n.leida ? 'default' : 'pointer',
                      background: n.leida ? 'transparent' : 'var(--surface-2)',
                    }}
                  >
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{n.titulo}</div>
                    <div style={{ fontSize: 12, color: 'var(--muted)' }}>{n.cuerpo}</div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
export { NotificationBell };
