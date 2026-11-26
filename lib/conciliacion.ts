import type { Db } from './db';

// Estados de una transacción de cobro. Se derivan de los eventos; no se guardan, así nunca quedan desfasados.
export type Estado = 'pendiente' | 'liquidada' | 'atrasada' | 'reembolsada' | 'contracargo';

export const ESTADOS: Record<Estado, { label: string; descripcion: string }> = {
  pendiente: { label: 'Pendiente', descripcion: 'Cobrada; la pasarela todavía no la liquida y está dentro del plazo.' },
  liquidada: { label: 'Liquidada', descripcion: 'Incluida en una liquidación (payout).' },
  atrasada: { label: 'Atrasada', descripcion: 'Venció el plazo de liquidación y no aparece en ningún payout.' },
  reembolsada: { label: 'Reembolsada', descripcion: 'Se devolvió: un reembolso revierte el cobro original.' },
  contracargo: { label: 'Contracargo', descripcion: 'El cliente desconoció el cargo ante su banco.' },
};

export type Transaccion = {
  externalId: string; source: string; type: string; plan: string | null;
  amount: number; fee: number; net: number; occurredAt: string; settlesAt: string;
  payout: string | null; estado: Estado;
};

export type PayoutRow = {
  externalId: string; paidAt: string; declared: number; expected: number; diff: number; items: number;
};

export type Excepcion = { tipo: string; ref: string; detalle: string; monto: number };

const n = (v: unknown) => Number(v ?? 0);
const usd = (v: number) => `USD ${v.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export async function conciliar(db: Db, businessId: number) {
  const rows = await db.query<{
    external_id: string; source: string; type: string; plan: string | null; amount_usd: string; fee_usd: string;
    occurred_at: string; settles_at: string; payout: string | null; reversal: string | null;
  }>(
    `select e.external_id, e.source, e.type, e.plan, e.amount_usd, e.fee_usd,
            e.occurred_at::text, coalesce(e.settles_at, e.occurred_at)::text as settles_at,
            p.external_id as payout,
            (select r.type from events r where r.business_id = e.business_id and r.refers_to = e.external_id
               and r.type in ('refund','chargeback') order by r.occurred_at limit 1) as reversal
       from events e left join payouts p on p.id = e.payout_id
      where e.business_id = $1 and e.source in ('lemonsqueezy','stripe','paddle')
        and e.type in ('subscription_payment','one_time_sale')
      order by e.occurred_at desc`, [businessId]);

  const now = Date.now();
  const transacciones: Transaccion[] = rows.map(r => {
    const amount = n(r.amount_usd), fee = n(r.fee_usd);
    const estado: Estado = r.reversal === 'chargeback' ? 'contracargo'
      : r.reversal === 'refund' ? 'reembolsada'
      : r.payout ? 'liquidada'
      : Date.parse(r.settles_at) <= now ? 'atrasada' : 'pendiente';
    return { externalId: r.external_id, source: r.source, type: r.type, plan: r.plan, amount, fee, net: amount - fee,
      occurredAt: r.occurred_at, settlesAt: r.settles_at, payout: r.payout, estado };
  });

  // Cada payout contra la suma esperada de sus cobros netos, menos los reembolsos que descontó.
  const pays = await db.query<{ external_id: string; paid_at: string; amount_usd: string; expected: string; items: number }>(
    `select p.external_id, p.paid_at::text, p.amount_usd,
            coalesce(sum(case when e.type in ('refund','chargeback') then -e.amount_usd else e.amount_usd - e.fee_usd end), 0) as expected,
            count(e.id)::int as items
       from payouts p left join events e on e.payout_id = p.id
      where p.business_id = $1 group by p.id order by p.paid_at desc`, [businessId]);
  const payouts: PayoutRow[] = pays.map(p => {
    const declared = n(p.amount_usd), expected = Math.round(n(p.expected) * 100) / 100;
    return { externalId: p.external_id, paidAt: p.paid_at, declared, expected, diff: Math.round((declared - expected) * 100) / 100, items: p.items };
  });

  const excepciones: Excepcion[] = [];
  for (const t of transacciones.filter(t => t.estado === 'atrasada')) {
    const dias = Math.floor((now - Date.parse(t.settlesAt)) / 86400000);
    excepciones.push({ tipo: 'Cobro sin liquidar', ref: t.externalId, monto: t.net,
      detalle: `${dias === 0 ? 'Debía liquidarse hoy' : `Debía liquidarse hace ${dias} día${dias === 1 ? '' : 's'}`} y no aparece en ningún payout. Reclamar a la pasarela.` });
  }
  for (const p of payouts.filter(p => p.diff !== 0)) {
    excepciones.push({ tipo: 'Payout con diferencia', ref: p.externalId, monto: p.diff,
      detalle: `La pasarela pagó ${usd(p.declared)} y sus ${p.items} movimientos suman ${usd(p.expected)}. Diferencia ${usd(p.diff)}.` });
  }
  const huerfanos = await db.query<{ external_id: string; refers_to: string; amount_usd: string }>(
    `select r.external_id, r.refers_to, r.amount_usd from events r
      where r.business_id = $1 and r.type in ('refund','chargeback') and r.refers_to is not null
        and not exists (select 1 from events o where o.business_id = r.business_id and o.external_id = r.refers_to)`, [businessId]);
  for (const h of huerfanos) {
    excepciones.push({ tipo: 'Reversión sin cobro original', ref: h.external_id, monto: -n(h.amount_usd),
      detalle: `Revierte "${h.refers_to}", que no existe en Vértice. Puede ser un cobro anterior a la integración o un error de la pasarela.` });
  }

  const resumen = Object.fromEntries((Object.keys(ESTADOS) as Estado[]).map(e => {
    const list = transacciones.filter(t => t.estado === e);
    return [e, { cantidad: list.length, neto: list.reduce((s, t) => s + t.net, 0) }];
  })) as Record<Estado, { cantidad: number; neto: number }>;

  return { transacciones, payouts, excepciones, resumen };
}
