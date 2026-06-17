import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '../../components/ui/Primitives';
import { configurarWompi, type ConfigurarWompiRequest, type PagosConfigResponse } from './api';
import { getErrorMessage } from '../../lib/errors';

interface WompiConfigPanelProps {
  config: PagosConfigResponse;
}

const WompiConfigPanel: React.FC<WompiConfigPanelProps> = ({ config }) => {
  const qc = useQueryClient();
  const [form, setForm] = useState<ConfigurarWompiRequest>({
    publicKey: '',
    privateKey: '',
    eventsSecret: '',
    integritySecret: '',
  });
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');

  const guardar = useMutation({
    mutationFn: () => configurarWompi(form),
    onSuccess: () => {
      setOk('Configuracion guardada. Los secretos no se muestran de nuevo por seguridad.');
      setError('');
      setForm({ publicKey: '', privateKey: '', eventsSecret: '', integritySecret: '' });
      void qc.invalidateQueries({ queryKey: ['pagos-config-me'] });
    },
    onError: (e) => {
      setOk('');
      setError(getErrorMessage(e, 'No se pudo guardar la configuracion de Wompi.'));
    },
  });

  if (!config.puedeConfigurar) return null;

  return (
    <section aria-label="Configurar pagos Wompi" className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
      <h3 className="text-sm font-black text-slate-900">Configurar Wompi</h3>
      <p className="mt-1 text-sm text-slate-500">
        Ingresa las claves de tu comercio Wompi. Se almacenan de forma segura en el servidor; nunca se
        muestran de nuevo en la interfaz.
      </p>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {(
          [
            ['publicKey', 'Public key'],
            ['privateKey', 'Private key'],
            ['eventsSecret', 'Events secret'],
            ['integritySecret', 'Integrity secret'],
          ] as const
        ).map(([field, label]) => (
          <label key={field} className="grid gap-1">
            <span className="text-xs font-bold text-slate-700">{label}</span>
            <input
              type="password"
              autoComplete="off"
              aria-label={label}
              value={form[field]}
              onChange={(e) => setForm((prev) => ({ ...prev, [field]: e.target.value }))}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#0F6E56] focus:ring-2 focus:ring-[#0F6E56]/10"
            />
          </label>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-3">
        <Button onClick={() => guardar.mutate()} disabled={guardar.isPending}>
          {guardar.isPending ? 'Guardando...' : 'Guardar configuracion Wompi'}
        </Button>
      </div>
      {error && (
        <p role="alert" className="mt-3 text-sm font-medium text-red-600">
          {error}
        </p>
      )}
      {ok && (
        <p role="status" className="mt-3 text-sm font-medium text-[#0F6E56]">
          {ok}
        </p>
      )}
    </section>
  );
};

export default WompiConfigPanel;
export { WompiConfigPanel };
