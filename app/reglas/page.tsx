import { revalidatePath } from 'next/cache';
import { getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

async function guardar(fd: FormData) {
  'use server';
  const key = String(fd.get('key') ?? '');
  const value = Number(String(fd.get('value') ?? '').replace(',', '.'));
  if (!key || !Number.isFinite(value) || value < 0) return;
  const db = await getDb();
  await db.query('update rules set value = $2 where business_id = (select min(id) from businesses) and key = $1', [key, value]);
  revalidatePath('/reglas');
  revalidatePath('/hoy');
}

export default async function Reglas() {
  const db = await getDb();
  const rules = await db.query<{ key: string; value: string; description: string }>(
    'select key, value, description from rules where business_id = (select min(id) from businesses) order by key');

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="text-2xl font-bold text-white">Reglas</h1>
      <p className="mt-1 text-sm text-grafito-400">
        Los umbrales del motor de reglas. Al cambiar uno, el semáforo de «Hoy» se recalcula con el valor nuevo; no hace falta tocar código.
      </p>
      <ul className="mt-6 grid gap-3 sm:grid-cols-2">
        {rules.map(r => (
          <li key={r.key} className="rounded-2xl border border-grafito-700 bg-grafito-900 p-4">
            <p className="text-sm text-white">{r.description}</p>
            <form action={guardar} className="mt-3 flex items-center gap-2">
              <input type="hidden" name="key" value={r.key} />
              <input name="value" defaultValue={Number(r.value).toLocaleString('es-AR')} inputMode="decimal" aria-label={r.description}
                className="w-28 rounded-lg border border-grafito-700 bg-grafito-950 px-3 py-1.5 font-mono text-white focus:border-marca focus:outline-none" />
              <button className="rounded-full bg-marca px-4 py-1.5 text-sm font-medium text-white hover:bg-marca-profundo">Guardar</button>
              <code className="ml-auto text-xs text-grafito-400">{r.key}</code>
            </form>
          </li>
        ))}
      </ul>
    </main>
  );
}
