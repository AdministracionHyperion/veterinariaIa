import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { estadoBadgeVariant, type BadgeVariant } from '../../shared/status';
import {
  ConfirmContext,
  ToastContext,
  type ConfirmOptions,
  type ToastVariant,
} from './FeedbackContext';

// Primitivas UI Vethosia Clinical Command Center — tokens CSS, sin colores hardcodeados.

const VAR_COLOR: Record<BadgeVariant, string> = {
  info: 'var(--info)',
  success: 'var(--success)',
  warn: 'var(--warn)',
  danger: 'var(--danger)',
  neutral: 'var(--muted)',
};

type ButtonVariant = 'primary' | 'ghost' | 'secondary' | 'danger' | 'destructive' | 'success' | 'whatsapp';
type ButtonSize = 'sm' | 'md' | 'lg';

export const Card: React.FC<
  React.PropsWithChildren<
    React.HTMLAttributes<HTMLDivElement> & { className?: string; elevated?: boolean; padding?: 'sm' | 'md' | 'lg' }
  >
> = ({ children, className = '', elevated = true, padding = 'md', ...props }) => {
  const pad = padding === 'sm' ? 'var(--space-4)' : padding === 'lg' ? 'var(--space-8)' : 'var(--space-6)';
  return (
    <div
      {...props}
      className={className}
      style={{
        ...props.style,
        background: elevated ? 'var(--surface-elevated)' : 'var(--surface)',
        border: '1px solid color-mix(in srgb, var(--border) 88%, transparent)',
        borderRadius: 'var(--radius)',
        boxShadow: elevated ? 'var(--shadow-md)' : 'var(--shadow-sm)',
        padding: pad,
      }}
    >
      {children}
    </div>
  );
};

export const Badge: React.FC<{ estado?: string; children?: React.ReactNode; size?: 'sm' | 'md' }> = ({
  estado,
  children,
  size = 'md',
}) => {
  const variant = estadoBadgeVariant(estado);
  const color = VAR_COLOR[variant];
  return (
    <span
      data-variant={variant}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        minHeight: size === 'sm' ? 22 : 26,
        fontSize: size === 'sm' ? 10.5 : 12,
        fontWeight: 800,
        letterSpacing: size === 'sm' ? '0.045em' : undefined,
        textTransform: size === 'sm' ? 'uppercase' : undefined,
        color,
        background: `color-mix(in srgb, ${color} 14%, transparent)`,
        border: `1px solid color-mix(in srgb, ${color} 34%, transparent)`,
        borderRadius: 999,
        padding: size === 'sm' ? '2px 9px' : '3px 10px',
      }}
    >
      {children ?? estado ?? ''}
    </span>
  );
};

export const Button: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: ButtonVariant;
    size?: ButtonSize;
    fullWidth?: boolean;
    loading?: boolean;
    loadingLabel?: string;
    iconOnly?: boolean;
  }
> = ({
  variant = 'primary',
  size = 'md',
  fullWidth,
  loading = false,
  loadingLabel,
  iconOnly = false,
  style,
  children,
  className = '',
  disabled,
  ...rest
}) => {
  if (iconOnly && !rest['aria-label']) {
    throw new Error('Button iconOnly requires aria-label.');
  }

  const resolvedVariant = variant === 'destructive' ? 'danger' : variant;
  const resolvedSize = iconOnly ? 'icon' : size;
  const isDisabled = disabled || loading;
  return (
    <button
      {...rest}
      disabled={isDisabled}
      aria-busy={loading ? true : rest['aria-busy']}
      data-variant={resolvedVariant}
      data-size={resolvedSize}
      data-full-width={fullWidth ? 'true' : undefined}
      className={`ui-button ${className}`}
      style={style}
    >
      {loading ? <span className="ui-button-spinner" aria-hidden="true" /> : null}
      {iconOnly ? <span className="ui-button-icon">{children}</span> : (loadingLabel && loading ? loadingLabel : children)}
    </button>
  );
};

type UiTone = 'accent' | BadgeVariant;

const TONE_TO_VARIANT: Record<UiTone, string> = {
  accent: 'accent',
  info: 'info',
  success: 'success',
  warn: 'warn',
  danger: 'danger',
  neutral: 'neutral',
};

type SharedFieldProps = {
  label: string;
  helpText?: React.ReactNode;
  errorText?: React.ReactNode;
  requiredIndicator?: React.ReactNode;
  containerClassName?: string;
  labelClassName?: string;
  controlClassName?: string;
};

function describedBy(...values: Array<string | undefined>): string | undefined {
  const clean = values.filter(Boolean);
  return clean.length > 0 ? clean.join(' ') : undefined;
}

function fieldIds(id: string | undefined, generatedId: string, helpText?: React.ReactNode, errorText?: React.ReactNode) {
  const controlId = id ?? generatedId;
  return {
    controlId,
    helpId: helpText ? `${controlId}-help` : undefined,
    errorId: errorText ? `${controlId}-error` : undefined,
  };
}

function FieldShell({
  controlId,
  label,
  required,
  requiredIndicator,
  helpText,
  errorText,
  helpId,
  errorId,
  containerClassName = '',
  labelClassName = '',
  children,
}: React.PropsWithChildren<
  SharedFieldProps & {
    controlId: string;
    required?: boolean;
    helpId?: string;
    errorId?: string;
  }
>) {
  return (
    <div className={`ui-field ${containerClassName}`}>
      <div className="ui-field-label-row">
        <label htmlFor={controlId} className={`ui-field-label ${labelClassName}`}>
          {label}
        </label>
        {required ? (
          <span className="ui-required" aria-hidden="true">
            {requiredIndicator ?? '*'}
          </span>
        ) : null}
      </div>
      {children}
      {helpText ? (
        <p id={helpId} className="ui-help">
          {helpText}
        </p>
      ) : null}
      {errorText ? (
        <p id={errorId} className="ui-error">
          {errorText}
        </p>
      ) : null}
    </div>
  );
}

export type FieldProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'children'> & SharedFieldProps;

export const Field: React.FC<FieldProps> = ({
  id,
  label,
  helpText,
  errorText,
  requiredIndicator,
  containerClassName,
  labelClassName,
  controlClassName = '',
  className = '',
  required,
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
  ...inputProps
}) => {
  const generatedId = React.useId();
  const { controlId, helpId, errorId } = fieldIds(id, generatedId, helpText, errorText);
  const invalid = Boolean(errorText) || ariaInvalid === true || ariaInvalid === 'true';
  return (
    <FieldShell
      controlId={controlId}
      label={label}
      required={required}
      requiredIndicator={requiredIndicator}
      helpText={helpText}
      errorText={errorText}
      helpId={helpId}
      errorId={errorId}
      containerClassName={containerClassName}
      labelClassName={labelClassName}
    >
      <input
        {...inputProps}
        id={controlId}
        required={required}
        aria-invalid={invalid ? true : ariaInvalid}
        aria-describedby={describedBy(ariaDescribedBy, helpId, errorId)}
        className={`ui-control ${controlClassName} ${className}`}
      />
    </FieldShell>
  );
};

export type SelectFieldProps = React.SelectHTMLAttributes<HTMLSelectElement> & SharedFieldProps;

export const SelectField: React.FC<SelectFieldProps> = ({
  id,
  label,
  helpText,
  errorText,
  requiredIndicator,
  containerClassName,
  labelClassName,
  controlClassName = '',
  className = '',
  required,
  children,
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
  ...selectProps
}) => {
  const generatedId = React.useId();
  const { controlId, helpId, errorId } = fieldIds(id, generatedId, helpText, errorText);
  const invalid = Boolean(errorText) || ariaInvalid === true || ariaInvalid === 'true';
  return (
    <FieldShell
      controlId={controlId}
      label={label}
      required={required}
      requiredIndicator={requiredIndicator}
      helpText={helpText}
      errorText={errorText}
      helpId={helpId}
      errorId={errorId}
      containerClassName={containerClassName}
      labelClassName={labelClassName}
    >
      <select
        {...selectProps}
        id={controlId}
        required={required}
        aria-invalid={invalid ? true : ariaInvalid}
        aria-describedby={describedBy(ariaDescribedBy, helpId, errorId)}
        className={`ui-control ${controlClassName} ${className}`}
      >
        {children}
      </select>
    </FieldShell>
  );
};

export type TextAreaFieldProps = React.TextareaHTMLAttributes<HTMLTextAreaElement> & SharedFieldProps;

export const TextAreaField: React.FC<TextAreaFieldProps> = ({
  id,
  label,
  helpText,
  errorText,
  requiredIndicator,
  containerClassName,
  labelClassName,
  controlClassName = '',
  className = '',
  required,
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
  ...textareaProps
}) => {
  const generatedId = React.useId();
  const { controlId, helpId, errorId } = fieldIds(id, generatedId, helpText, errorText);
  const invalid = Boolean(errorText) || ariaInvalid === true || ariaInvalid === 'true';
  return (
    <FieldShell
      controlId={controlId}
      label={label}
      required={required}
      requiredIndicator={requiredIndicator}
      helpText={helpText}
      errorText={errorText}
      helpId={helpId}
      errorId={errorId}
      containerClassName={containerClassName}
      labelClassName={labelClassName}
    >
      <textarea
        {...textareaProps}
        id={controlId}
        required={required}
        aria-invalid={invalid ? true : ariaInvalid}
        aria-describedby={describedBy(ariaDescribedBy, helpId, errorId)}
        className={`ui-control ${controlClassName} ${className}`}
      />
    </FieldShell>
  );
};

export const MetricTile: React.FC<{
  label: string;
  value: React.ReactNode;
  helper?: React.ReactNode;
  icon?: React.ReactNode;
  tone?: UiTone;
  status?: string;
  loading?: boolean;
  className?: string;
}> = ({ label, value, helper, icon, tone = 'accent', status, loading = false, className = '' }) => (
  <article className={`metric-tile ui-metric-tile ${className}`} data-tone={TONE_TO_VARIANT[tone]}>
    <div className="flex items-start justify-between gap-3">
      {icon ? <span className="ui-metric-tile-icon">{icon}</span> : null}
      {status ? <Badge estado={status} size="sm" /> : null}
    </div>
    <div>
      <p className="ui-metric-label">{label}</p>
      {loading ? <Skeleton className="mt-2" height={28} width="42%" /> : <div className="ui-metric-value">{value}</div>}
      {helper ? <p className="ui-metric-helper">{helper}</p> : null}
    </div>
  </article>
);

export interface DataListItem {
  id?: React.Key;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  metadata?: React.ReactNode;
  actions?: React.ReactNode;
  leading?: React.ReactNode;
}

export const DataList: React.FC<{
  items: DataListItem[];
  ariaLabel?: string;
  loading?: boolean;
  loadingText?: string;
  emptyTitle?: string;
  emptyMessage?: string;
  className?: string;
}> = ({
  items,
  ariaLabel,
  loading = false,
  loadingText = 'Cargando...',
  emptyTitle = 'Sin datos',
  emptyMessage,
  className = '',
}) => {
  if (loading) {
    return (
      <div role="status" className={`ui-data-list-loading ${className}`}>
        <Skeleton height={16} width="32%" />
        <Skeleton className="mt-3" height={14} width="64%" />
        <span className="sr-only">{loadingText}</span>
      </div>
    );
  }

  if (items.length === 0) {
    return <EmptyState titulo={emptyTitle} mensaje={emptyMessage} variant="compact" />;
  }

  return (
    <ul className={`ui-data-list ${className}`} aria-label={ariaLabel}>
      {items.map((item, index) => (
        <li key={item.id ?? index} className="ui-data-list-item">
          <div className="ui-data-list-row">
            <div className="flex min-w-0 gap-3">
              {item.leading ? <div className="shrink-0">{item.leading}</div> : null}
              <div className="ui-data-list-main">
                <div className="ui-data-list-title">{item.title}</div>
                {item.subtitle ? <div className="ui-data-list-subtitle">{item.subtitle}</div> : null}
                {item.metadata ? <div className="ui-data-list-meta">{item.metadata}</div> : null}
              </div>
            </div>
            {item.actions ? <div className="ui-data-list-actions">{item.actions}</div> : null}
          </div>
        </li>
      ))}
    </ul>
  );
};

export const Skeleton: React.FC<{ height?: number; width?: number | string; className?: string }> = ({
  height = 16,
  width = '100%',
  className = '',
}) => (
  <div
    aria-hidden
    className={`animate-pulse ${className}`}
    style={{
      height,
      width,
      borderRadius: 'var(--radius-sm)',
      background: 'color-mix(in srgb, var(--muted) 16%, transparent)',
    }}
  />
);

export const EmptyState: React.FC<{
  titulo: string;
  mensaje?: string;
  accion?: React.ReactNode;
  icon?: React.ReactNode;
  variant?: 'default' | 'controlled' | 'compact';
}> = ({ titulo, mensaje, accion, icon, variant = 'default' }) => (
  <div
    style={{
      textAlign: variant === 'compact' ? 'left' : 'center',
      padding: variant === 'compact' ? 'var(--space-5)' : 'var(--space-10) var(--space-6)',
      color: 'var(--muted)',
      border:
        variant === 'controlled'
          ? '1px solid color-mix(in srgb, var(--accent) 18%, var(--border))'
          : '1px dashed color-mix(in srgb, var(--border) 90%, transparent)',
      borderRadius: 'var(--radius)',
      background:
        variant === 'controlled'
          ? 'linear-gradient(135deg, color-mix(in srgb, var(--accent-soft) 70%, var(--surface)), var(--surface))'
          : 'color-mix(in srgb, var(--surface-2) 60%, var(--surface))',
    }}
  >
    {icon && (
      <div
        style={{
          margin: '0 auto var(--space-4)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: 48,
          height: 48,
          borderRadius: 'var(--radius-sm)',
          background: 'var(--accent-soft)',
          color: 'var(--accent)',
        }}
      >
        {icon}
      </div>
    )}
    <div style={{ fontWeight: 800, color: 'var(--text)', marginBottom: 8, fontSize: 15 }}>{titulo}</div>
    {mensaje && <div style={{ fontSize: 14, marginBottom: accion ? 20 : 0, maxWidth: 360, marginInline: 'auto' }}>{mensaje}</div>}
    {accion}
  </div>
);

export const InfoTile: React.FC<{
  label: string;
  value: React.ReactNode;
  hint?: string;
  icon?: React.ReactNode;
  tone?: BadgeVariant;
}> = ({ label, value, hint, icon, tone = 'info' }) => {
  const color = VAR_COLOR[tone];
  return (
    <div
      className="rounded-2xl border p-4"
      style={{
        borderColor: `color-mix(in srgb, ${color} 18%, var(--border))`,
        background: `linear-gradient(180deg, color-mix(in srgb, ${color} 6%, var(--surface)), var(--surface))`,
      }}
    >
      <div className="flex items-start gap-3">
        {icon ? (
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
            style={{ color, background: `color-mix(in srgb, ${color} 12%, transparent)` }}
          >
            {icon}
          </span>
        ) : null}
        <div className="min-w-0">
          <p className="text-[10px] font-black uppercase tracking-[0.14em] text-[var(--muted)]">{label}</p>
          <div className="mt-1 text-lg font-black text-[var(--text)]">{value}</div>
          {hint ? <p className="mt-1 text-sm leading-5 text-[var(--muted)]">{hint}</p> : null}
        </div>
      </div>
    </div>
  );
};

export const KpiCard: React.FC<{
  label: string;
  value: React.ReactNode;
  hint?: string;
  icon?: React.ReactNode;
  accent?: 'default' | 'info' | 'success' | 'warn' | 'danger';
  className?: string;
}> = ({ label, value, hint, icon, accent = 'default', className = '' }) => {
  const accentBg =
    accent === 'info'
      ? 'var(--info-soft)'
      : accent === 'success'
        ? 'var(--success-soft)'
        : accent === 'warn'
          ? 'var(--warn-soft)'
          : accent === 'danger'
            ? 'var(--danger-soft)'
            : 'var(--accent-soft)';
  const accentColor =
    accent === 'info'
      ? 'var(--info)'
      : accent === 'success'
        ? 'var(--success)'
        : accent === 'warn'
          ? 'var(--warn)'
          : accent === 'danger'
            ? 'var(--danger)'
            : 'var(--accent)';

  return (
    <div className={`veth-card ${className}`} style={{ padding: 'var(--space-5)' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--space-4)' }}>
        {icon && (
          <div
            style={{
              flexShrink: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 48,
              height: 48,
              borderRadius: 'var(--radius-sm)',
              background: accentBg,
              color: accentColor,
            }}
          >
            {icon}
          </div>
        )}
        <div style={{ minWidth: 0 }}>
          <p className="veth-section-label">{label}</p>
          <div className="veth-kpi-value" style={{ marginTop: 4 }}>
            {value}
          </div>
          {hint && <p style={{ marginTop: 6, fontSize: 13, color: 'var(--muted)' }}>{hint}</p>}
        </div>
      </div>
    </div>
  );
};

export const SectionHeader: React.FC<{
  title: string;
  description?: string;
  action?: React.ReactNode;
}> = ({ title, description, action }) => (
  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
    <div>
      <h2 style={{ fontSize: 17, fontWeight: 800, color: 'var(--text)', letterSpacing: '-0.01em' }}>{title}</h2>
      {description && <p style={{ marginTop: 4, fontSize: 14, color: 'var(--muted)' }}>{description}</p>}
    </div>
    {action}
  </div>
);

export const PageHeader: React.FC<{
  badge?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}> = ({ badge, title, description, action, className = '' }) => (
  <div
    className={`premium-card animate-fade-in ${className}`}
    style={{
      padding: 'var(--space-6)',
      background:
        'radial-gradient(circle at 96% 0%, color-mix(in srgb, var(--accent) 12%, transparent), transparent 34%), linear-gradient(180deg, rgba(255,255,255,0.98), rgba(248,251,252,0.92))',
    }}
  >
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 20 }}>
      <div style={{ minWidth: 0 }}>
        {badge && (
          <span
            style={{
              display: 'inline-flex',
              borderRadius: 999,
              padding: '4px 12px',
              fontSize: 11,
              fontWeight: 800,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              color: 'var(--accent)',
              background: 'var(--accent-soft)',
              border: '1px solid color-mix(in srgb, var(--accent) 20%, transparent)',
            }}
          >
            {badge}
          </span>
        )}
        <h1
          style={{
            marginTop: badge ? 12 : 0,
            fontSize: 'clamp(1.35rem, 2.5vw, 1.75rem)',
            fontWeight: 900,
            letterSpacing: '-0.02em',
            color: 'var(--text)',
          }}
        >
          {title}
        </h1>
        {description && (
          <p style={{ marginTop: 8, maxWidth: 640, fontSize: 14, lineHeight: 1.6, color: 'var(--muted)' }}>
            {description}
          </p>
        )}
      </div>
      {action}
    </div>
  </div>
);

export const ActionBar: React.FC<{
  children: React.ReactNode;
  sticky?: boolean;
  className?: string;
}> = ({ children, sticky = false, className = '' }) => (
  <div
    className={`${sticky ? 'veth-sticky-actions' : ''} ${className}`}
    style={{
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: 10,
      padding: sticky ? 'var(--space-3) 0' : undefined,
    }}
    role="toolbar"
    aria-label="Acciones"
  >
    {children}
  </div>
);

// ── Toast ────────────────────────────────────────────────────────────

interface ToastItem {
  id: number;
  message: string;
  variant: ToastVariant;
}

const TOAST_ICON: Record<ToastVariant, React.ReactNode> = {
  info: <Info className="h-4 w-4" />,
  success: <CheckCircle2 className="h-4 w-4" />,
  warn: <AlertTriangle className="h-4 w-4" />,
  error: <XCircle className="h-4 w-4" />,
};

const TOAST_COLOR: Record<ToastVariant, { bg: string; fg: string; border: string }> = {
  info: { bg: 'var(--info-soft)', fg: 'var(--info)', border: 'color-mix(in srgb, var(--info) 24%, transparent)' },
  success: { bg: 'var(--success-soft)', fg: 'var(--success)', border: 'color-mix(in srgb, var(--success) 24%, transparent)' },
  warn: { bg: 'var(--warn-soft)', fg: 'var(--warn)', border: 'color-mix(in srgb, var(--warn) 24%, transparent)' },
  error: { bg: 'var(--danger-soft)', fg: 'var(--danger)', border: 'color-mix(in srgb, var(--danger) 24%, transparent)' },
};

export const ToastProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  const [items, setItems] = useState<ToastItem[]>([]);
  const idRef = useRef(0);

  const toast = useCallback((message: string, variant: ToastVariant = 'info') => {
    const id = ++idRef.current;
    setItems((prev) => [...prev, { id, message, variant }]);
    window.setTimeout(() => {
      setItems((prev) => prev.filter((t) => t.id !== id));
    }, 4800);
  }, []);

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        style={{
          position: 'fixed',
          top: 16,
          right: 16,
          zIndex: 9999,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          maxWidth: 'min(420px, calc(100vw - 32px))',
          pointerEvents: 'none',
        }}
      >
        {items.map((item) => {
          const colors = TOAST_COLOR[item.variant];
          return (
            <div
              key={item.id}
              role="status"
              style={{
                pointerEvents: 'auto',
                display: 'flex',
                alignItems: 'flex-start',
                gap: 10,
                padding: '12px 14px',
                borderRadius: 'var(--radius-sm)',
                background: colors.bg,
                color: colors.fg,
                border: `1px solid ${colors.border}`,
                boxShadow: 'var(--shadow-md)',
                animation: 'toastIn 0.28s ease-out forwards',
                fontSize: 14,
                fontWeight: 600,
                lineHeight: 1.45,
              }}
            >
              <span style={{ flexShrink: 0, marginTop: 1 }}>{TOAST_ICON[item.variant]}</span>
              <span style={{ flex: 1 }}>{item.message}</span>
              <button
                type="button"
                aria-label="Cerrar notificación"
                onClick={() => setItems((prev) => prev.filter((t) => t.id !== item.id))}
                style={{
                  flexShrink: 0,
                  background: 'transparent',
                  border: 'none',
                  color: 'inherit',
                  opacity: 0.7,
                  cursor: 'pointer',
                  padding: 0,
                }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

// ── Confirm dialog ───────────────────────────────────────────────────

export const ConfirmProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  const [open, setOpen] = useState(false);
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const resolverRef = useRef<((value: boolean) => void) | null>(null);

  const confirm = useCallback((opts: ConfirmOptions) => {
    setOptions(opts);
    setOpen(true);
    return new Promise<boolean>((resolve) => {
      resolverRef.current = resolve;
    });
  }, []);

  const close = (result: boolean) => {
    setOpen(false);
    resolverRef.current?.(result);
    resolverRef.current = null;
    setOptions(null);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <ConfirmContext.Provider value={{ confirm }}>
      {children}
      {open && options && (
        <div
          role="presentation"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9998,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
            background: 'rgba(11, 18, 32, 0.45)',
            backdropFilter: 'blur(4px)',
          }}
          onClick={() => close(false)}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            aria-describedby="confirm-message"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 420,
              background: 'var(--surface)',
              borderRadius: 'var(--radius)',
              boxShadow: 'var(--shadow-lg)',
              border: '1px solid var(--border)',
              padding: 'var(--space-6)',
              animation: 'slideUp 0.25s ease-out forwards',
            }}
          >
            <h2 id="confirm-title" style={{ fontSize: 17, fontWeight: 800, color: 'var(--text)' }}>
              {options.title}
            </h2>
            <p id="confirm-message" style={{ marginTop: 10, fontSize: 14, color: 'var(--muted)', lineHeight: 1.55 }}>
              {options.message}
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 10, marginTop: 24 }}>
              <Button variant="ghost" onClick={() => close(false)}>
                {options.cancelLabel ?? 'Cancelar'}
              </Button>
              <Button
                variant={options.variant === 'danger' ? 'danger' : 'primary'}
                onClick={() => close(true)}
              >
                {options.confirmLabel ?? 'Confirmar'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
};

export const UIProviders: React.FC<React.PropsWithChildren> = ({ children }) => (
  <ToastProvider>
    <ConfirmProvider>{children}</ConfirmProvider>
  </ToastProvider>
);
