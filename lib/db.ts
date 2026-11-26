import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// Interfaz mínima común a PGlite (local) y postgres.js (Supabase u otro Postgres).
export type Db = {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  exec(sql: string): Promise<void>;
};

const g = globalThis as unknown as { __verticeDb?: Promise<Db> };

async function connect(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const postgres = (await import('postgres')).default;
    const sql = postgres(url, { prepare: false });
    return {
      query: async (q, p = []) => (await sql.unsafe(q, p as never[])) as never,
      exec: async (q) => { await sql.unsafe(q); },
    };
  }
  const { PGlite } = await import('@electric-sql/pglite');
  mkdirSync(join(process.cwd(), '.data'), { recursive: true });
  const pg = new PGlite(join(process.cwd(), '.data', 'pglite'));
  return {
    query: async (q, p = []) => (await pg.query(q, p)).rows as never,
    exec: async (q) => { await pg.exec(q); },
  };
}

async function init(): Promise<Db> {
  const db = await connect();
  await db.exec(readFileSync(join(process.cwd(), 'db', 'schema.sql'), 'utf8'));
  if (process.env.VERTICE_DEMO_SEED !== '0') {
    const [{ n }] = await db.query<{ n: number }>('select count(*)::int as n from businesses');
    if (n === 0) {
      const { seedDemo } = await import('./seed');
      await seedDemo(db);
    }
  }
  return db;
}

export function getDb(): Promise<Db> {
  g.__verticeDb ??= init();
  return g.__verticeDb;
}
