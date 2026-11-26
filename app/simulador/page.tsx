import { getDb } from '@/lib/db';
import { getBaseline, getGoals, goalTarget } from '@/lib/metas';
import Simulador from './Simulador';

export const dynamic = 'force-dynamic';

export default async function SimuladorPage() {
  const db = await getDb();
  const [biz] = await db.query<{ id: number }>('select id from businesses order by id limit 1');
  if (!biz) return <main className="p-8">No hay negocios cargados.</main>;
  const [base, goals] = await Promise.all([getBaseline(db, biz.id), getGoals(db, biz.id)]);
  const g = goals[0];

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="text-2xl font-bold text-white">¿Qué pasa si…?</h1>
      <p className="mt-1 text-sm text-grafito-400">Mové los controles y compará contra el ritmo de hoy. No cambia ningún dato.</p>
      <Simulador base={base} goal={g ? { name: g.name, saved: g.saved, target: goalTarget(g) } : null} />
    </main>
  );
}
