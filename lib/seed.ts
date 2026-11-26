import type { Db } from './db';
import { hashKey } from './events';

// Negocio ficticio para desarrollo y portfolio. Los datos reales nunca van acá.
export async function seedDemo(db: Db) {
  const [{ id }] = await db.query<{ id: number }>(
    "insert into businesses (name) values ('Faro Kits (demo)') returning id");

  const demoKey = process.env.VERTICE_DEMO_API_KEY || 'demo-vertice-local';
  await db.query('insert into api_keys (business_id, key_hash, label) values ($1, $2, $3)',
    [id, hashKey(demoKey), 'demo local']);

  const plans = [['basico', 'Básico', 12], ['pro', 'Pro', 20], ['negocio', 'Negocio', 35]] as const;
  for (const [code, name, price] of plans) {
    await db.query('insert into plans (business_id, code, name, price_usd) values ($1,$2,$3,$4)', [id, code, name, price]);
  }

  const fixed = [['Hosting y base de datos', 'infraestructura', 45], ['Herramientas de diseño', 'software', 30],
    ['Dominio y correo', 'infraestructura', 8], ['Contador', 'servicios', 120], ['Freelance de soporte', 'equipo', 250]] as const;
  for (const [name, cat, usd] of fixed) {
    await db.query('insert into fixed_costs (business_id, name, category, monthly_usd, valid_from) values ($1,$2,$3,$4,$5)',
      [id, name, cat, usd, '2026-01-01']);
  }

  await db.query(`insert into variable_cost_rules (business_id, name, match_type, match_channel, percent) values
    ($1, 'Comisión a revendedoras', 'affiliate_commission', 'revendedora', 50)`, [id]);

  const rules = [
    ['margen_objetivo', 25, 'Margen neto objetivo (%)'],
    ['margen_v2', 25, 'Margen neto para habilitar V2 / registro de marca (%)'],
    ['meses_v2', 3, 'Meses seguidos con margen_v2 para luz verde'],
    ['ventana_ads_h', 72, 'Ventana del kill-switch de ads (horas)'],
    ['gasto_min_ads', 30, 'Gasto mínimo antes de juzgar una campaña (USD)'],
    ['conv_min_ads', 5, 'Conversiones mínimas antes de juzgar una campaña'],
    ['churn_max', 8, 'Churn mensual máximo aceptable (%)'],
    ['suba_costo_fijo', 10, 'Suba de costo fijo que pide justificación (%)'],
    ['ls_fee_pct', 5, 'Comisión porcentual de Lemon Squeezy (%)'],
    ['ls_fee_fijo', 0.5, 'Comisión fija de Lemon Squeezy por cobro (USD)'],
    ['ls_dias_liquidacion', 14, 'Días hasta que Lemon Squeezy liquida un cobro'],
  ] as const;
  for (const [key, value, desc] of rules) {
    await db.query('insert into rules (business_id, key, value, description) values ($1,$2,$3,$4)', [id, key, value, desc]);
  }

  await db.query(`insert into revenue_targets (business_id, label, monthly_usd) values ($1,'Año 1',3000),($1,'Año 2',9000)`, [id]);
  await db.query(`insert into goals (business_id, name, one_time_cost_usd, monthly_living_usd, cushion_months, saved_usd)
    values ($1, 'Año sabático', 2500, 1100, 6, 1800)`, [id]);

  // Eventos de los últimos 120 días con un generador determinístico.
  let s = 7;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const now = Date.now();
  let k = 0;
  for (let back = 120; back >= 0; back--) {
    const day = new Date(now - back * 86400000);
    const at = (h: number) => new Date(Math.min(now, day.getTime() - (day.getUTCHours() - h) * 3600000));
    const subs = Math.floor(rnd() * 5);
    for (let i = 0; i < subs; i++) {
      const [code, , price] = plans[Math.floor(rnd() * 3)];
      const t = at(12 + i);
      await insert(db, id, { source: 'lemonsqueezy', type: 'subscription_payment', plan: code, amount: price,
        fee: +(price * 0.05 + 0.5).toFixed(2), at: t, settle: new Date(t.getTime() + 14 * 86400000), k: k++ });
    }
    if (rnd() < 0.6) {
      const t = at(15);
      await insert(db, id, { source: 'lemonsqueezy', type: 'one_time_sale', channel: 'kits', amount: 9,
        fee: 0.95, at: t, settle: new Date(t.getTime() + 14 * 86400000), k: k++ });
    }
    if (rnd() < 0.5) {
      await insert(db, id, { source: 'manual', type: 'affiliate_commission', channel: rnd() < 0.4 ? 'revendedora' : 'directo',
        amount: +(4 + rnd() * 18).toFixed(2), fee: 0, at: at(18), settle: new Date(at(18).getTime() + 30 * 86400000), k: k++ });
    }
    const dayStr = day.toISOString().slice(0, 10);
    await db.query(`insert into ad_spend (business_id, day, platform, campaign, spend_usd, conversions, revenue_usd)
      values ($1,$2,'meta','Kits hogar',$3,$4,$5)`, [id, dayStr, +(3 + rnd() * 6).toFixed(2), Math.floor(rnd() * 2), +(rnd() * 20).toFixed(2)]);
  }
  // Un costo nuevo este mes y una campaña que quema plata en los últimos 3 días.
  const today = new Date(now).toISOString().slice(0, 10);
  await db.query(`insert into fixed_costs (business_id, name, category, monthly_usd, valid_from)
    values ($1, 'Herramienta de email marketing', 'software', 29, $2)`, [id, today.slice(0, 8) + '01']);
  for (let back = 0; back < 3; back++) {
    const day = new Date(now - back * 86400000).toISOString().slice(0, 10);
    await db.query(`insert into ad_spend (business_id, day, platform, campaign, spend_usd, conversions, revenue_usd)
      values ($1,$2,'meta','Revendedoras frío',15,0,4)`, [id, day]);
  }

  // Suscriptores: 40 activos desde antes de este mes, 4 cancelados este mes y algunos en prueba.
  const monthStart = new Date(today.slice(0, 8) + '01T12:00:00Z').getTime();
  for (let i = 0; i < 44; i++) {
    const started = new Date(monthStart - (10 + i * 2) * 86400000).toISOString();
    const canceled = i < 4 ? new Date(Math.min(now, monthStart + (i + 1) * 86400000)).toISOString() : null;
    await db.query(`insert into subscriptions (business_id, external_id, plan, status, trial_started_at, started_at, canceled_at)
      values ($1,$2,$3,$4,$5,$6,$7)`, [id, `demo-sub-${i}`, plans[i % 3][0], canceled ? 'canceled' : 'active',
      new Date(Date.parse(started) - 3 * 86400000).toISOString(), started, canceled]);
  }
  for (let i = 0; i < 6; i++) {
    await db.query(`insert into subscriptions (business_id, external_id, plan, status, trial_started_at)
      values ($1,$2,'basico','trial',$3)`, [id, `demo-trial-${i}`, new Date(now - i * 86400000).toISOString()]);
  }

  // Reembolso de un cobro real de hace 20 días y uno huérfano (revierte un cobro que no está en Vértice).
  const [orig] = await db.query<{ external_id: string; amount_usd: string }>(
    `select external_id, amount_usd from events where business_id = $1 and type = 'subscription_payment'
      and occurred_at < now() - interval '20 days' order by occurred_at desc limit 1`, [id]);
  await insert(db, id, { source: 'lemonsqueezy', type: 'refund', amount: Number(orig.amount_usd), fee: 0,
    at: new Date(now - 3 * 86400000), refersTo: orig.external_id, k: k++ });
  await insert(db, id, { source: 'lemonsqueezy', type: 'refund', amount: 12, fee: 0,
    at: new Date(now - 9 * 86400000), refersTo: 'invoice-historico-881', k: k++ });

  await seedPayouts(db, id);
}

// Payouts quincenales de la pasarela. Quedan 3 cobros vencidos sin liquidar y un payout con USD 3,20 de menos.
async function seedPayouts(db: Db, id: number) {
  const vencidos = await db.query<{ id: number }>(
    `select id from events where business_id = $1 and source = 'lemonsqueezy'
      and type in ('subscription_payment','one_time_sale') and settles_at <= now()
      order by settles_at desc limit 3`, [id]);
  const skip = vencidos.map(v => v.id);
  const buckets = await db.query<{ b: string }>(
    `select distinct to_char(date_trunc('month', settles_at) + case when extract(day from settles_at) > 15
              then interval '15 days' else interval '0 days' end, 'YYYY-MM-DD') as b
       from events where business_id = $1 and source = 'lemonsqueezy' and settles_at <= now() order by b`, [id]);
  for (const [i, { b }] of buckets.entries()) {
    const [p] = await db.query<{ id: number }>(
      `insert into payouts (business_id, source, external_id, paid_at, amount_usd) values ($1,'lemonsqueezy',$2,$3::date + 1,0) returning id`,
      [id, `po-${b}`, b]);
    await db.query(
      `update events set payout_id = $2 where business_id = $1 and source = 'lemonsqueezy' and settles_at <= now()
          and payout_id is null and not (id = any($4::int[]))
          and to_char(date_trunc('month', settles_at) + case when extract(day from settles_at) > 15
                then interval '15 days' else interval '0 days' end, 'YYYY-MM-DD') = $3`, [id, p.id, b, skip]);
    const descuento = i === buckets.length - 2 ? 3.2 : 0;
    await db.query(
      `update payouts set amount_usd = (select coalesce(sum(case when type in ('refund','chargeback') then -amount_usd
          else amount_usd - fee_usd end), 0) from events where payout_id = $1) - $2 where id = $1`, [p.id, descuento]);
  }
}

async function insert(db: Db, id: number, e: { source: string; type: string; channel?: string; plan?: string;
  amount: number; fee: number; at: Date; settle?: Date; refersTo?: string; k: number }) {
  await db.query(`insert into events (business_id, source, external_id, type, channel, plan, amount_usd, fee_usd, occurred_at, settles_at, refers_to)
    values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
    [id, e.source, `demo-${e.k}`, e.type, e.channel ?? null, e.plan ?? null, e.amount, e.fee,
     e.at.toISOString(), (e.settle ?? e.at).toISOString(), e.refersTo ?? null]);
}
