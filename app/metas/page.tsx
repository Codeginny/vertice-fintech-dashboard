import { getDb } from '@/lib/db';
import { getBaseline, getGoals, goalStatus } from '@/lib/metas';

export const dynamic = 'force-dynamic';

const usd = (v: number) => `USD ${v.toLocaleString('es-AR', { maximumFractionDigits: 0 })}`;

export default async function Metas() {
  const db = await getDb();
  const [biz] = await db.query<{ id: number }>('select id from businesses order by id limit 1');
  if (!biz) return <main className="p-8">No hay negocios cargados.</main>;
  const [base, goals] = await Promise.all([getBaseline(db, biz.id), getGoals(db, biz.id)]);

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="text-2xl font-bold text-white">Metas</h1>
      <p className="mt-1 text-sm text-grafito-400">
        Ritmo actual: neto promedio de {usd(base.avgNet)} por mes en los últimos {base.monthlyNets.length} meses completos.
      </p>

      {goals.length === 0 && <p className="mt-6 text-grafito-400">Todavía no cargaste metas.</p>}

      {goals.map(g => {
        const s = goalStatus(g, base);
        return (
          <section key={g.id} className={`mt-6 rounded-xl border p-5 ${s.ready ? 'border-exito/50 bg-exito/5' : 'border-grafito-700 bg-grafito-900'}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-lg font-medium text-white">{g.name}</h2>
              <span className={`rounded-full px-3 py-1 text-xs font-medium ${s.ready ? 'bg-exito text-grafito-950' : 'bg-grafito-800 text-grafito-200'}`}>
                {s.ready ? 'Listo' : 'En camino'}
              </span>
            </div>

            <div className="mt-4 flex justify-between text-sm">
              <span>Ahorrado</span>
              <span className="font-mono">{usd(g.saved)} / {usd(s.target)}</span>
            </div>
            <div className="mt-2 h-3 overflow-hidden rounded-full bg-grafito-800">
              <div className="h-full rounded-full bg-marca" style={{ width: `${s.progress * 100}%` }} />
            </div>

            <dl className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
              <div><dt className="text-grafito-400">Costos únicos</dt><dd className="font-mono text-white">{usd(g.oneTimeCost)}</dd></div>
              <div><dt className="text-grafito-400">Colchón ({g.cushionMonths} meses × {usd(g.monthlyLiving)})</dt><dd className="font-mono text-white">{usd(g.cushionMonths * g.monthlyLiving)}</dd></div>
              <div>
                <dt className="text-grafito-400">Fecha estimada</dt>
                <dd className="font-mono text-white">
                  {s.monthsLeft === 0 ? 'Ya está el dinero' : s.eta ? `${s.eta} (${s.monthsLeft} meses)` : 'Con el ritmo actual no llega'}
                </dd>
              </div>
            </dl>

            <ul className="mt-4 space-y-1 text-sm">
              {s.checks.map(c => (
                <li key={c.text} className={c.ok ? 'text-exito' : 'text-grafito-400'}>{c.ok ? '✔' : '○'} {c.text}</li>
              ))}
            </ul>
          </section>
        );
      })}
    </main>
  );
}
