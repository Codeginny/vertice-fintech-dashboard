import { getDb } from '@/lib/db';
import { computeBreakeven } from '@/lib/engine';
import { evaluate, type Level } from '@/lib/semaforo';

export const dynamic = 'force-dynamic';

const usd = (v: number) => `USD ${v.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const LEVEL: Record<Level, string> = {
  verde: 'border-exito/40 bg-exito/5 text-exito',
  amarillo: 'border-yellow-300/40 bg-yellow-300/5 text-yellow-300',
  naranja: 'border-alerta/40 bg-alerta/5 text-alerta',
  rojo: 'border-peligro/40 bg-peligro/5 text-peligro',
};

function Stat({ label, value, hint, tone }: { label: string; value: string; hint?: string; tone?: 'ok' | 'mal' }) {
  const color = tone === 'ok' ? 'text-exito' : tone === 'mal' ? 'text-peligro' : 'text-white';
  return (
    <div className="rounded-xl border border-grafito-700 bg-grafito-900 p-4">
      <p className="text-xs uppercase tracking-wider text-grafito-400">{label}</p>
      <p className={`mt-1 font-mono text-2xl ${color}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-grafito-400">{hint}</p>}
    </div>
  );
}

export default async function Hoy() {
  const db = await getDb();
  const [biz] = await db.query<{ id: number }>('select id from businesses order by id limit 1');
  if (!biz) return <main className="p-8">No hay negocios cargados.</main>;
  const b = await computeBreakeven(db, biz.id);
  const signals = await evaluate(db, biz.id, b);

  const progress = b.breakevenMonth > 0 ? Math.min(100, (b.revenueMonth / b.breakevenMonth) * 100) : 100;
  const todayDone = b.revenueToday >= b.todayGoal;

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <header className="flex items-baseline justify-between">
        <h1 className="text-2xl font-bold text-white">
          Hoy
        </h1>
        <p className="text-sm text-grafito-400">{b.business} · {b.today}</p>
      </header>

      <section className="mt-6 space-y-2" aria-label="Semáforo">
        {signals.map(sig => (
          <div key={sig.id} className={`rounded-xl border p-4 ${LEVEL[sig.level]}`}>
            <p className="font-medium">● {sig.title}</p>
            <p className="mt-1 text-sm text-grafito-200">Por qué: {sig.why}</p>
          </div>
        ))}
      </section>

      <section className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Stat label="Meta de hoy (equilibrio)" value={usd(b.todayGoal)}
          hint={`Vendido hoy: ${usd(b.revenueToday)}`} tone={todayDone ? 'ok' : 'mal'} />
        <Stat label={`Meta de hoy (margen ${Math.round(b.targetMargin * 100)}%)`} value={usd(b.todayGoalWithMargin)} />
        <Stat label="Meta hasta el domingo" value={usd(b.weekGoal)} hint={`Quedan ${b.daysLeft} días en el mes`} />
      </section>

      <section className="mt-6 rounded-xl border border-grafito-700 bg-grafito-900 p-5">
        <div className="flex justify-between text-sm">
          <span>Equilibrio del mes</span>
          <span className="font-mono">{usd(b.revenueMonth)} / {usd(b.breakevenMonth)}</span>
        </div>
        <div className="mt-2 h-3 overflow-hidden rounded-full bg-grafito-800">
          <div className="h-full rounded-full bg-marca" style={{ width: `${progress}%` }} />
        </div>
        <p className="mt-2 text-xs text-grafito-400">
          Margen de contribución {Math.round(b.contributionMargin * 100)}% · con margen objetivo necesitás {usd(b.targetMonth)} en el mes.
        </p>
      </section>

      <section className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Stat label="Caja disponible" value={usd(b.cashAvailable)} hint="Ingresos ya liquidados por la pasarela" />
        <Stat label="Ganado, por liquidar" value={usd(b.cashPending)} hint="Rentable no es lo mismo que caja" />
      </section>
    </main>
  );
}
