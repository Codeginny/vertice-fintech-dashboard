'use server';

import { revalidatePath } from 'next/cache';
import { getDb } from '@/lib/db';
import { guardarFila, importarCsv } from '@/lib/carga';

export type Resultado = { ok: boolean; mensaje: string; errores?: string[] } | null;

async function businessId() {
  const db = await getDb();
  const [biz] = await db.query<{ id: number }>('select id from businesses order by id limit 1');
  if (!biz) throw new Error('No hay negocios cargados');
  return { db, id: biz.id };
}

const str = (fd: FormData, k: string) => String(fd.get(k) ?? '');

export async function cargarRapido(_: Resultado, fd: FormData): Promise<Resultado> {
  try {
    const { db, id } = await businessId();
    const status = await guardarFila(db, id, {
      fecha: str(fd, 'fecha'), tipo: str(fd, 'tipo'), monto_usd: str(fd, 'monto_usd'),
      categoria: str(fd, 'categoria'), canal: str(fd, 'canal'), notas: str(fd, 'notas'),
    }, 'manual');
    revalidatePath('/hoy');
    return status === 'created'
      ? { ok: true, mensaje: 'Guardado.' }
      : { ok: true, mensaje: 'Ya estaba cargado: no se sumó de nuevo (en ads, se actualizó el gasto del día).' };
  } catch (e) {
    return { ok: false, mensaje: (e as Error).message };
  }
}

export async function subirCsv(_: Resultado, fd: FormData): Promise<Resultado> {
  const file = fd.get('archivo');
  if (!(file instanceof File) || file.size === 0) return { ok: false, mensaje: 'Elegí un archivo CSV.' };
  if (file.size > 2_000_000) return { ok: false, mensaje: 'El archivo supera los 2 MB.' };
  try {
    const { db, id } = await businessId();
    const r = await importarCsv(db, id, await file.text());
    revalidatePath('/hoy');
    return {
      ok: r.errores.length === 0,
      mensaje: `${r.total} filas: ${r.created} nuevas, ${r.duplicate} ya estaban, ${r.errores.length} con error.`,
      errores: r.errores.slice(0, 20),
    };
  } catch (e) {
    return { ok: false, mensaje: (e as Error).message };
  }
}
