import type { Db } from './db';
import { type Breakeven, localToday, periodTotals } from './engine';

export type Level = 'verde' | 'amarillo' | 'naranja' | 'rojo';
export type Signal = { id: string; level: Level; title: string; why: string };

const usd = (v: number) => `USD ${v.toLocaleString('es-AR', { maximumFractionDigits: 2 })}`;
const pct = (v: number) => `${Math.round(v * 100)}%`;
const ORDER: Level[] = ['rojo', 'naranja', 'amarillo', 'verde'];

function monthBounds(year: number, month: number) { // month 1..12
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const mm = String(month).padStart(2, '0');
  return [`${year}-${mm}-01`, `${year}-${mm}-${last}`] as const;
}

export async function evaluate(db: Db, businessId: number, b: Breakeven): Promise<Signal[]> {
  const [biz] = await db.query<{ timezone: string }>('select timezone from businesses where id = $1', [businessId]);
  const rules = Object.fromEntries((await db.query<{ key: string; value: string }>(
    'select key, value from rules where business_id = $1', [businessId])).map(r => [r.key, Number(r.value)]));
  const r = (k: string, d: number) => rules[k] ?? d;
  const today = localToday(biz.timezone);
  const [y, m] = today.split('-').map(Number);
  const monthStart = `${today.slice(0, 8)}01`;
  const out: Signal[] = [];

  // 1. Cubrís costos
  out.push(b.netToDate >= 0
    ? { id: 'costos', level: 'verde', title: 'Cubrís costos este mes',
        why: `Neto al día de hoy ${usd(b.netToDate)}. Equilibrio del mes: ${usd(b.breakevenMonth)}; llevás ${usd(b.revenueMonth)}.` }
    : { id: 'costos', level: 'rojo', title: 'Todavía no escales ni registres marca',
        why: `Neto al día de hoy ${usd(b.netToDate)}. Faltan ${usd(Math.max(0, b.breakevenMonth - b.revenueMonth))} para el equilibrio del mes.` });

  // 2. Pasar a V2 / registrar marca: N meses completos seguidos con margen neto > umbral
  const need = r('meses_v2', 3), minMargin = r('margen_v2', 25) / 100;
  const margins: number[] = [];
  for (let i = 1; i <= need; i++) {
    const dt = new Date(Date.UTC(y, m - 1 - i, 1));
    const [from, to] = monthBounds(dt.getUTCFullYear(), dt.getUTCMonth() + 1);
    const t = await periodTotals(db, businessId, biz.timezone, from, to);
    margins.push(t.revenue > 0 ? (t.revenue - t.variable - t.ads - t.fixedMonthly) / t.revenue : -1);
  }
  const okMonths = margins.findIndex(x => x <= minMargin);
  const streak = okMonths === -1 ? need : okMonths;
  out.push(streak >= need
    ? { id: 'v2', level: 'verde', title: 'Luz verde para la V2 y el registro de marca',
        why: `${need} meses seguidos con margen neto mayor a ${pct(minMargin)} (${margins.map(pct).join(', ')}).` }
    : { id: 'v2', level: 'amarillo', title: 'Todavía no pases a la V2',
        why: `Llevás ${streak} de ${need} meses seguidos con margen mayor a ${pct(minMargin)}. Últimos meses: ${margins.map(x => x === -1 ? 'sin ventas' : pct(x)).join(', ')}.` });

  // 3. Kill-switch de ads: sólo juzga campañas con gasto o conversiones mínimas en la ventana
  const days = Math.max(1, Math.ceil(r('ventana_ads_h', 72) / 24));
  const campaigns = await db.query<{ platform: string; campaign: string; spend: string; conv: string; rev: string }>(
    `select platform, campaign, sum(spend_usd) as spend, sum(conversions) as conv, sum(revenue_usd) as rev
       from ad_spend where business_id = $1 and day > $2::date - $3::int and day <= $2::date
      group by platform, campaign`, [businessId, today, days]);
  const roasBreakeven = 1 / b.contributionMargin;
  for (const c of campaigns) {
    const spend = Number(c.spend), conv = Number(c.conv), rev = Number(c.rev);
    if (spend < r('gasto_min_ads', 30) && conv < r('conv_min_ads', 5)) continue;
    const roas = spend > 0 ? rev / spend : 0;
    if (roas < roasBreakeven) {
      out.push({ id: `ads-${c.platform}-${c.campaign}`, level: 'naranja', title: `Pausá o revisá la campaña "${c.campaign}" (${c.platform})`,
        why: `En ${days * 24} h gastó ${usd(spend)} y devolvió ${usd(rev)}: ROAS ${roas.toFixed(2).replace(".", ",")}, por debajo del equilibrio ${roasBreakeven.toFixed(2).replace(".", ",")}.` });
    }
  }

  // 4. CPA contra el precio de entrada
  const [entry] = await db.query<{ price: string }>('select min(price_usd) as price from plans where business_id = $1', [businessId]);
  const [adsMonth] = await db.query<{ spend: string; conv: string }>(
    `select coalesce(sum(spend_usd),0) as spend, coalesce(sum(conversions),0) as conv
       from ad_spend where business_id = $1 and day between $2::date and $3::date`, [businessId, monthStart, today]);
  const entryPrice = Number(entry?.price ?? 0), conv = Number(adsMonth.conv);
  if (entryPrice > 0 && conv > 0) {
    const cpa = Number(adsMonth.spend) / conv;
    if (cpa > entryPrice) {
      out.push({ id: 'cpa', level: 'naranja', title: 'Cada cliente te cuesta más de lo que paga el primer mes',
        why: `CPA del mes ${usd(cpa)} (${usd(Number(adsMonth.spend))} / ${conv} conversiones) contra un plan de entrada de ${usd(entryPrice)}.` });
    }
  }

  // 5. Churn mensual
  const [ch] = await db.query<{ base: number; lost: number }>(
    `select count(*) filter (where started_at < $2::date and (canceled_at is null or canceled_at >= $2::date))::int as base,
            count(*) filter (where started_at < $2::date and canceled_at >= $2::date and canceled_at <= $3::date + 1)::int as lost
       from subscriptions where business_id = $1`, [businessId, monthStart, today]);
  if (ch.base > 0) {
    const churn = ch.lost / ch.base, max = r('churn_max', 8) / 100;
    if (churn > max) {
      out.push({ id: 'churn', level: 'naranja', title: 'Se están yendo suscriptores',
        why: `Churn del mes ${pct(churn)} (${ch.lost} de ${ch.base}), por encima del máximo de ${pct(max)}.` });
    }
  }

  // 6. Caja trabada: rentable pero sin plata para los próximos 15 días de costos fijos
  const next15 = b.fixedMonth * 15 / b.daysInMonth;
  if (b.netToDate >= 0 && b.cashAvailable < next15) {
    out.push({ id: 'caja', level: 'naranja', title: 'Sos rentable, pero la caja está corta',
      why: `Caja disponible ${usd(b.cashAvailable)} contra ${usd(next15)} de costos fijos de los próximos 15 días. Hay ${usd(b.cashPending)} por liquidar.` });
  }

  // 7. Auditoría de gastos: costos fijos nuevos o que subieron este mes
  const jump = r('suba_costo_fijo', 10) / 100;
  const changed = await db.query<{ name: string; monthly_usd: string; prev: string | null }>(
    `select c.name, c.monthly_usd,
            (select p.monthly_usd from fixed_costs p where p.business_id = c.business_id and p.name = c.name
               and p.valid_from < c.valid_from order by p.valid_from desc limit 1) as prev
       from fixed_costs c where c.business_id = $1 and c.valid_from between $2::date and $3::date`,
    [businessId, monthStart, today]);
  const perClient = entryPrice * b.contributionMargin;
  for (const c of changed) {
    const now = Number(c.monthly_usd), prev = c.prev === null ? null : Number(c.prev);
    const delta = prev === null ? now : now - prev;
    if (prev !== null && now <= prev * (1 + jump)) continue;
    const clients = perClient > 0 ? Math.ceil(delta / perClient) : 0;
    out.push({ id: `costo-${c.name}`, level: 'amarillo',
      title: prev === null ? `Gasto nuevo: ${c.name}` : `${c.name} subió ${pct(now / prev - 1)}`,
      why: `Suma ${usd(delta)} por mes. Necesitás ${clients} clientes más del plan de entrada sólo para pagarlo.` });
  }

  return out.sort((a, z) => ORDER.indexOf(a.level) - ORDER.indexOf(z.level));
}
