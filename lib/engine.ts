import type { Db } from './db';

const INCOME = ['subscription_payment', 'one_time_sale', 'affiliate_commission', 'fintech_referral', 'other_income'];
const NEGATIVE = ['refund', 'chargeback'];

export type Breakeven = {
  business: string;
  today: string;
  daysInMonth: number;
  daysLeft: number;            // incluye hoy
  revenueMonth: number;        // ingresos brutos menos reembolsos
  revenueToday: number;
  variableMonth: number;       // fees + reglas variables + costos variables cargados
  fixedMonth: number;          // costos fijos del mes completo
  fixedToDate: number;         // prorrateados por días reales
  adsMonth: number;
  netToDate: number;
  contributionMargin: number;  // 0..1
  breakevenMonth: number;      // facturación del mes para neto 0
  targetMonth: number;         // facturación del mes para el margen objetivo
  targetMargin: number;
  todayGoal: number;           // lo que falta por día para llegar al equilibrio
  todayGoalWithMargin: number;
  weekGoal: number;            // de hoy al domingo (dentro del mes)
  cashAvailable: number;       // ingresos ya liquidados
  cashPending: number;         // ganado pero todavía no liquidado
};

const n = (v: unknown) => Number(v ?? 0);
const r2 = (v: number) => Math.round(v * 100) / 100;

// Ingresos netos de reembolsos y costos variables de un período (fechas locales, inclusivas).
export async function periodTotals(db: Db, businessId: number, tz: string, from: string, to: string) {
  const [row] = await db.query<{ income: string; negative: string; fees: string; varcost: string }>(
    `select coalesce(sum(amount_usd) filter (where type = any($5)), 0) as income,
            coalesce(sum(amount_usd) filter (where type = any($6)), 0) as negative,
            coalesce(sum(fee_usd) filter (where type = any($5)), 0) as fees,
            coalesce(sum(amount_usd) filter (where type = 'variable_cost'), 0) as varcost
       from events where business_id = $1 and (occurred_at at time zone $2)::date between $3::date and $4::date`,
    [businessId, tz, from, to, INCOME, NEGATIVE]);
  const ruled = await db.query<{ extra: string }>(
    `select coalesce(sum(e.amount_usd * r.percent / 100), 0) as extra
       from events e join variable_cost_rules r on r.business_id = e.business_id
        and coalesce(r.match_type, e.type) = e.type and coalesce(r.match_channel, e.channel, '') = coalesce(e.channel, '')
      where e.business_id = $1 and e.type = any($5) and (e.occurred_at at time zone $2)::date between $3::date and $4::date`,
    [businessId, tz, from, to, INCOME]);
  const [{ ads }] = await db.query<{ ads: string }>(
    'select coalesce(sum(spend_usd), 0) as ads from ad_spend where business_id = $1 and day between $2::date and $3::date',
    [businessId, from, to]);
  const [{ fixed }] = await db.query<{ fixed: string }>(
    `select coalesce(sum(monthly_usd), 0) as fixed from fixed_costs
      where business_id = $1 and valid_from <= $3::date and (valid_to is null or valid_to >= $2::date)`,
    [businessId, from, to]);
  const revenue = n(row.income) - n(row.negative);
  const variable = n(row.fees) + n(row.varcost) + n(ruled[0].extra);
  return { revenue, variable, ads: n(ads), fixedMonthly: n(fixed) };
}

export function localToday(tz: string) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(new Date());
}

export async function computeBreakeven(db: Db, businessId: number): Promise<Breakeven> {
  const [biz] = await db.query<{ name: string; timezone: string }>(
    'select name, timezone from businesses where id = $1', [businessId]);
  const today = localToday(biz.timezone);
  const [y, m, d] = today.split('-').map(Number);
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const monthStart = `${today.slice(0, 8)}01`;
  const daysLeft = daysInMonth - d + 1;

  const events = await db.query<{ type: string; channel: string | null; amount_usd: string; fee_usd: string; day: string; settled: boolean }>(
    `select type, channel, amount_usd, fee_usd,
            to_char((occurred_at at time zone $2)::date, 'YYYY-MM-DD') as day,
            coalesce(settles_at, occurred_at) <= now() as settled
       from events
      where business_id = $1
        and (occurred_at at time zone $2)::date between $3::date and $4::date`,
    [businessId, biz.timezone, monthStart, today]);

  const varRules = await db.query<{ match_type: string | null; match_channel: string | null; percent: string }>(
    'select match_type, match_channel, percent from variable_cost_rules where business_id = $1', [businessId]);

  let revenueMonth = 0, revenueToday = 0, variableMonth = 0, cashAvailable = 0, cashPending = 0;
  for (const e of events) {
    const amt = n(e.amount_usd);
    if (INCOME.includes(e.type)) {
      revenueMonth += amt;
      if (e.day === today) revenueToday += amt;
      variableMonth += n(e.fee_usd);
      for (const rule of varRules) {
        if ((rule.match_type ?? e.type) === e.type && (rule.match_channel ?? e.channel) === e.channel) {
          variableMonth += amt * n(rule.percent) / 100;
        }
      }
      const net = amt - n(e.fee_usd);
      if (e.settled) cashAvailable += net; else cashPending += net;
    } else if (NEGATIVE.includes(e.type)) {
      revenueMonth -= amt;
      if (e.day === today) revenueToday -= amt;
      cashAvailable -= amt;
    } else if (e.type === 'variable_cost') {
      variableMonth += amt;
    }
  }

  const [{ fixed }] = await db.query<{ fixed: string }>(
    `select coalesce(sum(monthly_usd), 0) as fixed from fixed_costs
      where business_id = $1 and valid_from <= $3::date and (valid_to is null or valid_to >= $2::date)`,
    [businessId, monthStart, today]);
  const fixedMonth = n(fixed);
  const fixedToDate = fixedMonth * d / daysInMonth;

  const [{ ads }] = await db.query<{ ads: string }>(
    'select coalesce(sum(spend_usd), 0) as ads from ad_spend where business_id = $1 and day between $2::date and $3::date',
    [businessId, monthStart, today]);
  const adsMonth = n(ads);

  const [marginRule] = await db.query<{ value: string }>(
    "select value from rules where business_id = $1 and key = 'margen_objetivo'", [businessId]);
  const targetMargin = marginRule ? n(marginRule.value) / 100 : 0.25;

  // Margen de contribución real del mes; sin ventas todavía, se asume 100%.
  const contributionMargin = revenueMonth > 0 ? Math.max(0.01, 1 - variableMonth / revenueMonth) : 1;
  // Los ads ya gastados se tratan como costo fijo del mes.
  const toCover = fixedMonth + adsMonth;
  const breakevenMonth = toCover / contributionMargin;
  const targetMonth = toCover / Math.max(0.01, contributionMargin - targetMargin);

  // Faltante repartido entre los días que quedan (hoy incluido), sin contar lo ya vendido hoy.
  const before = revenueMonth - revenueToday;
  const todayGoal = Math.max(0, (breakevenMonth - before) / daysLeft);
  const todayGoalWithMargin = Math.max(0, (targetMonth - before) / daysLeft);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0 = domingo
  const daysToSunday = Math.min(dow === 0 ? 1 : 8 - dow, daysLeft);
  const weekGoal = todayGoal * daysToSunday;

  return {
    business: biz.name, today, daysInMonth, daysLeft,
    revenueMonth: r2(revenueMonth), revenueToday: r2(revenueToday), variableMonth: r2(variableMonth),
    fixedMonth: r2(fixedMonth), fixedToDate: r2(fixedToDate), adsMonth: r2(adsMonth),
    netToDate: r2(revenueMonth - variableMonth - fixedToDate - adsMonth),
    contributionMargin: r2(contributionMargin), breakevenMonth: r2(breakevenMonth),
    targetMonth: r2(targetMonth), targetMargin,
    todayGoal: r2(todayGoal), todayGoalWithMargin: r2(todayGoalWithMargin), weekGoal: r2(weekGoal),
    cashAvailable: r2(cashAvailable), cashPending: r2(cashPending),
  };
}
