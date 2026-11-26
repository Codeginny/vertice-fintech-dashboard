import { getDb } from '@/lib/db';
import { localToday } from '@/lib/engine';
import Formularios from './Formularios';

export const dynamic = 'force-dynamic';

export default async function Cargar() {
  const db = await getDb();
  const [biz] = await db.query<{ timezone: string }>('select timezone from businesses order by id limit 1');
  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="text-2xl font-bold text-white">Cargar</h1>
      <p className="mt-1 text-sm text-grafito-400">
        Lo que no llega solo por la pasarela: afiliados, referidos, ads y costos.
      </p>
      <Formularios hoy={localToday(biz?.timezone ?? 'UTC')} />
    </main>
  );
}
