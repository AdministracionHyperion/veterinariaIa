import React from 'react';
import { estadoBadgeVariant, type BadgeVariant } from '../../shared/status';

// Primitivas de UI basadas en tokens CSS (sin colores hardcodeados). Nivel "Notion":
// superficies limpias, radios suaves, foco accesible.

const VAR_COLOR: Record<BadgeVariant, string> = {
  info: 'var(--info)',
  success: 'var(--success)',
  warn: 'var(--warn)',
  danger: 'var(--danger)',
  neutral: 'var(--muted)',
};

export const Card: React.FC<React.PropsWithChildren<{ className?: string }>> = ({ children, className }) => (
  <div
    className={className}
    style={{
      background: 'var(--surface)',
      border: '1px solid color-mix(in srgb, var(--border) 86%, transparent)',
      borderRadius: 16,
      boxShadow: '0 18px 45px -32px rgba(15, 23, 42, 0.45)',
      padding: 'var(--space-6)',
    }}
  >
    {children}
  </div>
);

export const Badge: React.FC<{ estado?: string; children?: React.ReactNode }> = ({ estado, children }) => {
  const variant = estadoBadgeVariant(estado);
  const color = VAR_COLOR[variant];
  return (
    <span
      data-variant={variant}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        fontSize: 12,
        fontWeight: 600,
        color,
        background: `color-mix(in srgb, ${color} 14%, transparent)`,
        border: `1px solid color-mix(in srgb, ${color} 30%, transparent)`,
        borderRadius: 999,
        padding: '2px 10px',
      }}
    >
      {children ?? estado ?? ''}
    </span>
  );
};

export const Button: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' }
> = ({ variant = 'primary', style, children, ...rest }) => (
  <button
    {...rest}
    style={{
      background: variant === 'primary' ? 'var(--accent)' : 'transparent',
      color: variant === 'primary' ? 'var(--accent-contrast)' : 'var(--text)',
      border: variant === 'primary' ? 'none' : '1px solid var(--border)',
      borderRadius: 'var(--radius-sm)',
      padding: '8px 16px',
      fontWeight: 600,
      cursor: rest.disabled ? 'not-allowed' : 'pointer',
      opacity: rest.disabled ? 0.5 : 1,
      ...style,
    }}
  >
    {children}
  </button>
);

export const Skeleton: React.FC<{ height?: number; width?: number | string }> = ({
  height = 16,
  width = '100%',
}) => (
  <div
    aria-hidden
    style={{
      height,
      width,
      borderRadius: 8,
      background: 'color-mix(in srgb, var(--muted) 18%, transparent)',
    }}
    className="animate-pulse"
  />
);

export const EmptyState: React.FC<{ titulo: string; mensaje?: string; accion?: React.ReactNode }> = ({
  titulo,
  mensaje,
  accion,
}) => (
  <div
    style={{
      textAlign: 'center',
      padding: 'var(--space-8)',
      color: 'var(--muted)',
      border: '1px dashed color-mix(in srgb, var(--border) 92%, transparent)',
      borderRadius: 16,
      background: 'color-mix(in srgb, var(--muted) 6%, transparent)',
    }}
  >
    <div style={{ fontWeight: 700, color: 'var(--text)', marginBottom: 8 }}>{titulo}</div>
    {mensaje && <div style={{ fontSize: 14, marginBottom: 16 }}>{mensaje}</div>}
    {accion}
  </div>
);
