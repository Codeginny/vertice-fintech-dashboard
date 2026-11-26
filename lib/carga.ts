import { createHash } from 'node:crypto';
import type { Db } from './db';
import { insertEvent, type EventInput } from './events';

// Tipos que acepta la carga manual y el CSV (en castellano) y a qué se traducen.
export const TIPOS = {
  suscripcion: 'subscription_payment',
  venta: 'one_time_sale',
  afiliado: 'affiliate_commission',
  referido: 'fintech_referral',
  otro_ingreso: 'other_income',
  reembolso: 'refund',
  contracargo: 'chargeback',
  costo_variable: 'variable_cost',
  costo_fijo: null,
  ads: null,
} as const;
export type Tipo = keyof typeof TIPOS;

export type Fila = {
  fecha: string; tipo: string; categoria?: string; monto_usd: string; canal?: string;
  plan?: string; id_externo?: string; notas?: string;
};

export const COLUMNAS = ['fecha', 'tipo', 'categoria', 'monto_usd', 'canal', 'plan', 'id_externo', 'notas'] as const;

// Acepta "12,50", "1.234,50" y "12.50".
function parseMonto(v: string) {
  const s = v.trim().replace(/\s|USD|\$/gi, '');
  const norm = s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : s;
  const n = Number(norm);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null;
}

// Guarda una fila. Sin id_externo, el id sale del contenido de la fila: la misma fila nunca entra dos veces.
export async function guardarFila(db: Db, businessId: number, f: Fila, source: 'manual' | 'csv'): Promise<'created' | 'duplicate'> {
  const tipo = f.tipo?.trim().toLowerCase() as Tipo;
  if (!(tipo in TIPOS)) throw new Error(`tipo "${f.tipo}" no válido (usá: ${Object.keys(TIPOS).join(', ')})`);
  const f0 = f.fecha?.trim() ?? '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f0) || Number.isNaN(Date.parse(f0)) || new Date(f0).toISOString().slice(0, 10) !== f0) throw new Error(`fecha "${f.fecha}" no válida (formato AAAA-MM-DD)`);
  const monto = parseMonto(f.monto_usd ?? '');
  if (monto === null) throw new Error(`monto "${f.monto_usd}" no válido`);
  const fecha = f.fecha.trim();
  const categoria = f.categoria?.trim() || undefined, canal = f.canal?.trim() || undefined;

  if (tipo === 'costo_fijo') {
    if (!categoria) throw new Error('un costo fijo necesita categoría (el nombre del gasto)');
    const rows = await db.query(
      `insert into fixed_costs (business_id, name, category, monthly_usd, valid_from)
       select $1, $2, $3, $4, $5
        where not exists (select 1 from fixed_costs where business_id = $1 and name = $2 and valid_from = $5)
       returning id`, [businessId, categoria, canal ?? 'general', monto, fecha]);
    return rows.length ? 'created' : 'duplicate';
  }

  if (tipo === 'ads') {
    const rows = await db.query(
      `insert into ad_spend (business_id, day, platform, campaign, spend_usd)
       values ($1, $2, $3, $4, $5)
       on conflict (business_id, day, platform, campaign) do update set spend_usd = excluded.spend_usd
       returning (xmax = 0) as inserted`,
      [businessId, fecha, canal ?? 'sin-plataforma', categoria ?? 'sin-campaña', monto]);
    return (rows[0] as { inserted: boolean }).inserted ? 'created' : 'duplicate';
  }

  const externalId = f.id_externo?.trim()
    || createHash('sha256').update([fecha, tipo, categoria, monto, canal, f.plan, f.notas].join('|')).digest('hex').slice(0, 24);
  const event: EventInput = {
    source, external_id: externalId, type: TIPOS[tipo]!, channel: canal ?? categoria, plan: f.plan?.trim() || undefined,
    amount_usd: monto, fee_usd: 0, occurred_at: `${fecha}T12:00:00Z`,
    meta: { categoria, notas: f.notas?.trim() || undefined },
  };
  return insertEvent(db, businessId, event);
}

// CSV con comillas opcionales; separador coma o punto y coma (Excel en castellano usa ;).
export function parseCsv(text: string): Fila[] {
  const lines = text.replace(/^﻿/, '').split(/\r?\n/).filter(l => l.trim());
  if (!lines.length) return [];
  const sep = (lines[0].match(/;/g)?.length ?? 0) > (lines[0].match(/,/g)?.length ?? 0) ? ';' : ',';
  const split = (line: string) => {
    const out: string[] = []; let cur = '', q = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (q) { if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; }
      else if (c === '"') q = true;
      else if (c === sep) { out.push(cur); cur = ''; }
      else cur += c;
    }
    out.push(cur);
    return out.map(s => s.trim());
  };
  const header = split(lines[0]).map(h => h.toLowerCase());
  const missing = ['fecha', 'tipo', 'monto_usd'].filter(c => !header.includes(c));
  if (missing.length) throw new Error(`Faltan columnas: ${missing.join(', ')}. Usá la plantilla.`);
  return lines.slice(1).map(l => {
    const cells = split(l);
    return Object.fromEntries(header.map((h, i) => [h, cells[i] ?? ''])) as Fila;
  });
}

export async function importarCsv(db: Db, businessId: number, text: string) {
  const filas = parseCsv(text);
  let created = 0, duplicate = 0;
  const errores: string[] = [];
  for (const [i, f] of filas.entries()) {
    try {
      (await guardarFila(db, businessId, f, 'csv')) === 'created' ? created++ : duplicate++;
    } catch (e) {
      errores.push(`Fila ${i + 2}: ${(e as Error).message}`);
    }
  }
  return { total: filas.length, created, duplicate, errores };
}
