import React, { useMemo, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Building2, Hospital, Loader2, Stethoscope } from 'lucide-react';
import { completarOnboarding, type CompletarOnboardingInput } from '../features/tenant/api';
import { useMe } from '../features/tenant/hooks';
import { meQueryKeyRoot } from '../features/tenant/queryKeys';
import { requestFreshIdToken } from '../lib/apiClient';
import { useAuth } from '../hooks/useAuth';
import { Button, Card, PageHeader } from '../components/ui/Primitives';
import { getErrorMessage } from '../lib/errors';

const OPTIONS: Array<{
  value: CompletarOnboardingInput['accountType'];
  label: string;
  description: string;
  Icon: typeof Stethoscope;
}> = [
  {
    value: 'vet_individual',
    label: 'Veterinario individual',
    description: 'Plan propio, consumo individual y dashboard veterinario.',
    Icon: Stethoscope,
  },
  {
    value: 'veterinaria',
    label: 'Veterinaria u hospital',
    description: 'Cuenta de clinica con veterinarios vinculados y plan propio.',
    Icon: Hospital,
  },
  {
    value: 'entidad',
    label: 'Entidad',
    description: 'Plan maestro para sedes, brigadas y cobertura territorial.',
    Icon: Building2,
  },
];

const inputClass =
  'min-h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none transition-all placeholder:text-slate-400 focus:border-[#0F6E56] focus:ring-2 focus:ring-[#0F6E56]/12';

const Onboarding: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { firebaseUser } = useAuth();
  const { data: me, isLoading } = useMe();
  const [accountType, setAccountType] = useState<CompletarOnboardingInput['accountType']>('vet_individual');
  const [nombreCuenta, setNombreCuenta] = useState('');
  const [ciudad, setCiudad] = useState('');
  const [pais, setPais] = useState('Colombia');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hasMembership = Boolean(me?.role ?? me?.rol);
  const selected = useMemo(() => OPTIONS.find((item) => item.value === accountType) ?? OPTIONS[0], [accountType]);

  if (!isLoading && hasMembership) {
    return <Navigate to="/" replace />;
  }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await completarOnboarding({
        accountType,
        nombreCuenta: nombreCuenta.trim(),
        ciudad: ciudad.trim() || undefined,
        pais: pais.trim() || undefined,
      });
      requestFreshIdToken();
      await firebaseUser?.getIdToken(true);
      await queryClient.invalidateQueries({ queryKey: meQueryKeyRoot });
      navigate('/', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo completar el onboarding.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto grid max-w-4xl gap-6 py-4 animate-fade-in">
      <PageHeader
        badge="Configuracion inicial"
        title="Tipo de cuenta"
        description="Define el owner del plan y el contexto operativo antes de crear pacientes o consultas."
      />

      <form onSubmit={submit} className="grid gap-5">
        <div className="grid gap-3 md:grid-cols-3">
          {OPTIONS.map(({ value, label, description, Icon }) => {
            const active = accountType === value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => setAccountType(value)}
                className={`rounded-2xl border p-4 text-left transition ${
                  active
                    ? 'border-[#0F6E56] bg-emerald-50 text-slate-950 shadow-sm'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                }`}
                aria-pressed={active}
              >
                <Icon className="h-5 w-5 text-[#0F6E56]" />
                <strong className="mt-3 block text-sm">{label}</strong>
                <span className="mt-1 block text-xs leading-5 text-slate-500">{description}</span>
              </button>
            );
          })}
        </div>

        <Card padding="lg">
          <div className="mb-4 flex items-center gap-3">
            <selected.Icon className="h-5 w-5 text-[#0F6E56]" />
            <div>
              <h2 className="text-lg font-black text-slate-950">{selected.label}</h2>
              <p className="text-sm text-slate-500">{selected.description}</p>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            <label className="grid gap-1.5 text-xs font-bold text-slate-500 md:col-span-3">
              Nombre de la cuenta
              <input
                required
                minLength={2}
                maxLength={120}
                value={nombreCuenta}
                onChange={(event) => setNombreCuenta(event.target.value)}
                className={inputClass}
                placeholder={
                  accountType === 'vet_individual'
                    ? 'Dr(a). Nombre'
                    : accountType === 'veterinaria'
                      ? 'Clinica Veterinaria'
                      : 'Entidad u organizacion'
                }
              />
            </label>
            <label className="grid gap-1.5 text-xs font-bold text-slate-500">
              Ciudad
              <input
                value={ciudad}
                onChange={(event) => setCiudad(event.target.value)}
                className={inputClass}
                placeholder="Bogota"
              />
            </label>
            <label className="grid gap-1.5 text-xs font-bold text-slate-500">
              Pais
              <input
                value={pais}
                onChange={(event) => setPais(event.target.value)}
                className={inputClass}
              />
            </label>
          </div>

          {error && (
            <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="mt-5 flex justify-end">
            <Button type="submit" disabled={saving || nombreCuenta.trim().length < 2}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Crear cuenta
            </Button>
          </div>
        </Card>
      </form>
    </div>
  );
};

export default Onboarding;
export { Onboarding };
