import type { Db } from './db';
import { localToday, periodTotals } from './engine';
import { type Baseline, NO_CHANGES, project } from './proyeccion';

export type { Baseline };

export type Goal = {
  id: number; name: string; oneTimeCost: number; monthlyLiving: number; cushionMonths: number;
  multiplier: number; consecutiveMonths: number; saved: number;
};

export type GoalStatus = {
  goal: Goal; target: number; progress: number; missing: number;
  monthsLeft: number | null; eta: string | null; ready: boolean;
  checks: { ok: boolean; text: string }[];
};

const n = (v: unknown) => Number(v ?? 0);
const usd = (v: number) => `USD ${v.toLocaleString('es-AR', { maximumFractionDigits: 0 })}`;

export async function getBaseline(db: Db, businessId: number, months = 3): Promise<Baseline> {
  const [biz] = await db.query<{ timezone: string }>('select timezone from businesses where id = $1', [businessId]);
  const [y, m] = localToday(biz.timezone).split('-').map(Number);

  const monthlyNets: Baseline['monthlyNets'] = [];
  let rev = 0, vari = 0, ads = 0, fixed = 0, from = '', to = '';
  for (let i = 1; i <= months; i++) {
    const d = new Date(Date.UTC(y, m - 1 - i, 1));
    const yy = d.getUTCFullYear(), mm = d.getUTCMonth() + 1;
    const last = new Date(Date.UTC(yy, mm, 0)).getUTCDate();
    const p = `${yy}-${String(mm).padStart(2, '0')}`;
    const t = await periodTotals(db, businessId, biz.timezone, `${p}-01`, `${p}-${last}`);
    if (i === 1) to = `${p}-${last}`;
    from = `${p}-01`;
    monthlyNets.push({ month: p, net: t.revenue - t.variable - t.ads - t.fixedMonthly });
    rev += t.revenue; vari += t.variable; ads += t.ads; fixed = i === 1 ? t.fixedMonthly : fixed;
  }

  const [subs] = await db.query<{ active: number; mrr: string }>(
    `select count(*)::int as active, coalesce(sum(p.price_usd), 0) as mrr
       from subscriptions s left join plans p on p.business_id = s.business_id and p.code = s.plan
      where s.business_id = $1 and s.status = 'active'`, [businessId]);
  const [sub3] = await db.query<{ subrev: string }>(
    `select coalesce(sum(amount_usd), 0) as subrev from events
      where business_id = $1 and type = 'subscription_payment'
        and (occurred_at at time zone $2)::date between $3::date and $4::date`,
    [businessId, biz.timezone, from, to]);
  const [cur] = await db.query<{ fixed: string }>(
    `select coalesce(sum(monthly_usd), 0) as fixed from fixed_costs
      where business_id = $1 and valid_from <= current_date and (valid_to is null or valid_to >= current_date)`, [businessId]);
  const [adsRow] = await db.query<{ spend: string; conv: string }>(
    `select coalesce(sum(spend_usd), 0) as spend, coalesce(sum(conversions), 0) as conv
       from ad_spend where business_id = $1 and day > current_date - 90`, [businessId]);
  const [ch] = await db.query<{ base: number; lost: number }>(
    `select count(*) filter (where status = 'active' or canceled_at >= now() - interval '90 days')::int as base,
            count(*) filter (where canceled_at >= now() - interval '90 days')::int as lost
       from subscriptions where business_id = $1`, [businessId]);

  const activeSubs = subs.active;
  const mrr = n(subs.mrr);
  return {
    monthlyNets,
    avgNet: monthlyNets.reduce((s, x) => s + x.net, 0) / months,
    activeSubs, mrr,
    avgPrice: activeSubs ? mrr / activeSubs : 0,
    subRevenue: n(sub3.subrev) / months,
    otherIncome: Math.max(0, (rev - n(sub3.subrev)) / months),
    variableRatio: rev > 0 ? vari / rev : 0,
    fixedMonthly: n(cur.fixed) || fixed,
    adsMonthly: ads / months,
    cpa: n(adsRow.conv) > 0 ? n(adsRow.spend) / n(adsRow.conv) : 0,
    churn: ch.base > 0 ? Math.min(1, ch.lost / ch.base / 3) : 0, // promedio mensual de 90 días
  };
}

export async function getGoals(db: Db, businessId: number): Promise<Goal[]> {
  const rows = await db.query<Record<string, string | number>>('select * from goals where business_id = $1 order by id', [businessId]);
  return rows.map(r => ({
    id: n(r.id), name: String(r.name), oneTimeCost: n(r.one_time_cost_usd), monthlyLiving: n(r.monthly_living_usd),
    cushionMonths: n(r.cushion_months), multiplier: n(r.income_multiplier), consecutiveMonths: n(r.consecutive_months), saved: n(r.saved_usd),
  }));
}

export function goalTarget(g: Goal) {
  return g.oneTimeCost + g.cushionMonths * g.monthlyLiving;
}

export function addMonths(months: number) {
  const d = new Date();
  d.setUTCMonth(d.getUTCMonth() + months);
  return d.toLocaleDateString('es-AR', { month: 'long', year: 'numeric' });
}

export function goalStatus(g: Goal, b: Baseline): GoalStatus {
  const target = goalTarget(g);
  const missing = Math.max(0, target - g.saved);
  const monthsLeft = project(b, NO_CHANGES, { saved: g.saved, target }).goalMonth;
  const needed = g.monthlyLiving * g.multiplier;
  const recent = b.monthlyNets.slice(0, g.consecutiveMonths);
  const incomeOk = recent.length >= g.consecutiveMonths && recent.every(x => x.net >= needed);
  const checks = [
    { ok: incomeOk, text: `Neto de ${usd(needed)} o más (${g.multiplier.toLocaleString('es-AR')}× tu costo de vida) durante ${g.consecutiveMonths} meses seguidos. Últimos: ${recent.map(x => usd(x.net)).join(', ')}.` },
    { ok: missing === 0, text: `Colchón y costos únicos en caja: ${usd(g.saved)} de ${usd(target)}.` },
  ];
  return {
    goal: g, target, progress: target > 0 ? Math.min(1, g.saved / target) : 1, missing,
    monthsLeft, eta: monthsLeft === null ? null : addMonths(monthsLeft),
    ready: checks.every(c => c.ok), checks,
  };
}
