'use client';

import { useMemo, useState } from 'react';
import { type Baseline, type Levers, HORIZON, NO_CHANGES, project } from '@/lib/proyeccion';

type Props = { base: Baseline; goal: { name: string; saved: number; target: number } | null };
const usd = (v: number) => `USD ${Math.round(v).toLocaleString('es-AR')}`;
function Slider({ label, value, min, max, step, unit, onChange }: {
  label: string; value: number; min: number; max: number; step: number; unit: string; onChange: (v: number) => void;
}) {
  return (
    <label className="block">
      <span className="flex justify-between text-sm">
        <span>{label}</span>
        <span className="font-mono text-marca">{value > 0 ? '+' : ''}{value}{unit}</span>
      </span>
      <input type="range" className="mt-2 w-full accent-[#6d5dfc]" min={min} max={max} step={step} value={value}
        onChange={e => onChange(Number(e.target.value))} />
    </label>
  );
}

function Compare({ label, base, sim, fmt = usd, better = 'up' }: {
  label: string; base: string | number; sim: string | number; fmt?: (v: number) => string; better?: 'up' | 'down';
}) {
  const show = (v: string | number) => (typeof v === 'number' ? fmt(v) : v);
  const changed = show(base) !== show(sim);
  const good = typeof base === 'number' && typeof sim === 'number' ? (better === 'up' ? sim > base : sim < base) : false;
  return (
    <div className="rounded-xl border border-grafito-700 bg-grafito-900 p-4">
      <p className="text-xs uppercase tracking-wider text-grafito-400">{label}</p>
      <p className={`mt-1 font-mono text-2xl ${!changed ? 'text-white' : good ? 'text-marca' : 'text-alerta'}`}>{show(sim)}</p>
      <p className="mt-1 text-xs text-grafito-400">Hoy: {show(base)}</p>
    </div>
  );
}

export default function Simulador({ base, goal }: Props) {
  const [l, setL] = useState<Levers>(NO_CHANGES);
  const set = (k: keyof Levers) => (v: number) => setL(prev => ({ ...prev, [k]: v }));
  const now = useMemo(() => project(base, NO_CHANGES, goal), [base, goal]);
  const sim = useMemo(() => project(base, l, goal), [base, l, goal]);
  const when = (m: number | null) => (m === null ? `No llega en ${HORIZON / 12} años` : m === 0 ? 'Ya está' : `${m} meses`);

  return (
    <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[320px_1fr]">
      <section className="space-y-5 rounded-xl border border-grafito-700 bg-grafito-900 p-5">
        <Slider label="Precio de los planes" value={l.price} min={-30} max={50} step={5} unit="%" onChange={set('price')} />
        <Slider label="Suscriptores extra hoy" value={l.extraSubs} min={-20} max={200} step={5} unit="" onChange={set('extraSubs')} />
        <Slider label="Churn mensual" value={l.churn} min={-5} max={10} step={1} unit=" pts" onChange={set('churn')} />
        <Slider label="Inversión en ads" value={l.ads} min={-100} max={300} step={10} unit="%" onChange={set('ads')} />
        <Slider label="Costos fijos" value={l.fixed} min={-50} max={100} step={5} unit="%" onChange={set('fixed')} />
        <Slider label="Costos variables" value={l.variable} min={-50} max={50} step={5} unit="%" onChange={set('variable')} />
        <button type="button" onClick={() => setL(NO_CHANGES)} className="text-sm text-grafito-400 underline hover:text-white">
          Volver a hoy
        </button>
      </section>

      <section>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Compare label="Neto del próximo mes" base={now.nets[0]} sim={sim.nets[0]} />
          <Compare label="Neto dentro de 12 meses" base={now.nets[11]} sim={sim.nets[11]} />
          <Compare label="MRR dentro de 12 meses" base={now.mrrs[11]} sim={sim.mrrs[11]} />
          {goal && (
            <Compare label={`Meta: ${goal.name}`} base={when(now.goalMonth)} sim={when(sim.goalMonth)} />
          )}
        </div>
        <p className="mt-4 text-sm text-grafito-400">
          Supuestos: churn {Math.round(sim.churn * 100)}% mensual, {sim.newSubs.toFixed(1).replace('.', ',')} altas por mes con los ads
          {base.cpa > 0 ? ` (CPA ${usd(base.cpa)})` : ' (sin datos de CPA)'}
          {sim.steadySubs !== null && `; a la larga se estabiliza en ~${Math.round(sim.steadySubs)} suscriptores`}.
          Los costos variables son el {Math.round(base.variableRatio * 100)}% de los ingresos hoy.
        </p>
      </section>
    </div>
  );
}
