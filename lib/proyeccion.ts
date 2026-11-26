// Proyección única que usan Metas y el simulador. Sin dependencias de servidor: corre también en el navegador.

export type Baseline = {
  monthlyNets: { month: string; net: number }[]; // meses completos, del más reciente al más viejo
  avgNet: number;
  activeSubs: number;
  mrr: number;
  avgPrice: number;
  subRevenue: number;      // cobros de suscripción, promedio mensual de los meses completos
  otherIncome: number;     // el resto de los ingresos, promedio mensual
  variableRatio: number;   // costos variables / ingresos
  fixedMonthly: number;
  adsMonthly: number;
  cpa: number;             // costo por conversión de ads (0 si no hay datos)
  churn: number;           // mensual, 0..1
};

export type Levers = { price: number; extraSubs: number; churn: number; ads: number; fixed: number; variable: number };
export const NO_CHANGES: Levers = { price: 0, extraSubs: 0, churn: 0, ads: 0, fixed: 0, variable: 0 };
export const HORIZON = 36;

export type GoalInput = { saved: number; target: number };

// Mes a mes: los suscriptores bajan por churn y suben con los que traen los ads (gasto / CPA).
// Se arranca de los cobros reales de suscripción (no de la tabla de suscriptores), así el primer mes
// sin cambios coincide con el neto promedio de los últimos meses.
export function project(b: Baseline, l: Levers, goal: GoalInput | null) {
  const price = b.avgPrice * (1 + l.price / 100);
  const churn = Math.max(0, b.churn + l.churn / 100);
  const ads = b.adsMonthly * (1 + l.ads / 100);
  const fixed = b.fixedMonthly * (1 + l.fixed / 100);
  const varRatio = Math.min(1, b.variableRatio * (1 + l.variable / 100));
  const newSubs = b.cpa > 0 ? ads / b.cpa : 0;
  const payingNow = b.avgPrice > 0 ? b.subRevenue / b.avgPrice : 0;
  // Altas que hoy compensan el churn: sólo cuenta como crecimiento lo que traen los ads por encima de eso.
  const replacement = payingNow * Math.max(0, b.churn);
  const baseNew = b.cpa > 0 ? b.adsMonthly / b.cpa : 0;
  const growth = newSubs - baseNew + replacement;

  let subs = payingNow + l.extraSubs, saved = goal?.saved ?? 0, goalMonth: number | null = null;
  if (goal && saved >= goal.target) goalMonth = 0;
  const nets: number[] = [], mrrs: number[] = [];
  for (let t = 1; t <= HORIZON; t++) {
    const mrr = subs * price;
    const net = (mrr + b.otherIncome) * (1 - varRatio) - fixed - ads;
    nets.push(net); mrrs.push(mrr);
    saved += Math.max(0, net);
    if (goal && goalMonth === null && saved >= goal.target) goalMonth = t;
    subs = Math.max(0, subs * (1 - churn) + growth);
  }
  return { nets, mrrs, goalMonth, newSubs: growth, churn, steadySubs: churn > 0 ? growth / churn : null };
}
