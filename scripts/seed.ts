// Reinicia la base local (PGlite) y carga el negocio ficticio. Correr con el servidor apagado.
import { rmSync } from 'node:fs';
import { join } from 'node:path';

if (process.env.DATABASE_URL) {
  console.error('DATABASE_URL está definida: este script sólo reinicia la base local.');
  process.exit(1);
}
rmSync(join(process.cwd(), '.data', 'pglite'), { recursive: true, force: true });
(async () => {
const { getDb } = await import('../lib/db');
const db = await getDb();
const [{ n }] = await db.query<{ n: number }>('select count(*)::int as n from events');
console.log(`Base local lista con ${n} eventos de demo.`);
})();
