import { createHmac, timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { getDb, type Db } from '@/lib/db';
import { insertEvent, type EventInput } from '@/lib/events';

// Webhook de Lemon Squeezy. Configurar en LS: URL /api/webhooks/lemonsqueezy y el mismo
// signing secret que LEMONSQUEEZY_WEBHOOK_SECRET. LEMONSQUEEZY_BUSINESS_ID elige el negocio.

type LsPayload = {
  meta: { event_name: string; test_mode?: boolean };
  data: { id: string; type: string; attributes: Record<string, unknown> };
};

const SUB_STATUS: Record<string, 'trial' | 'active' | 'canceled'> = {
  on_trial: 'trial', active: 'active', past_due: 'active', paused: 'canceled',
  cancelled: 'canceled', expired: 'canceled', unpaid: 'canceled',
};

function validSignature(raw: string, signature: string | null, secret: string) {
  if (!signature) return false;
  const digest = Buffer.from(createHmac('sha256', secret).update(raw).digest('hex'));
  const given = Buffer.from(signature);
  return digest.length === given.length && timingSafeEqual(digest, given);
}

async function rule(db: Db, businessId: number, key: string, fallback: number) {
  const [r] = await db.query<{ value: string }>('select value from rules where business_id = $1 and key = $2', [businessId, key]);
  return r ? Number(r.value) : fallback;
}

// Busca el plan por código o nombre de la variante; si no hay coincidencia, usa el nombre tal cual.
async function planFor(db: Db, businessId: number, name: unknown) {
  if (typeof name !== 'string' || !name) return undefined;
  const [p] = await db.query<{ code: string }>(
    'select code from plans where business_id = $1 and (lower(code) = lower($2) or lower(name) = lower($2))', [businessId, name]);
  return p?.code ?? name;
}

export async function POST(req: Request) {
  const secret = process.env.LEMONSQUEEZY_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ error: 'Falta LEMONSQUEEZY_WEBHOOK_SECRET' }, { status: 500 });

  const raw = await req.text();
  if (!validSignature(raw, req.headers.get('x-signature'), secret)) {
    return NextResponse.json({ error: 'Firma inválida' }, { status: 401 });
  }

  const { meta, data } = JSON.parse(raw) as LsPayload;
  const a = data.attributes;
  const db = await getDb();
  const businessId = Number(process.env.LEMONSQUEEZY_BUSINESS_ID || 1);

  const feePct = await rule(db, businessId, 'ls_fee_pct', 5);
  const feeFixed = await rule(db, businessId, 'ls_fee_fijo', 0.5);
  const settleDays = await rule(db, businessId, 'ls_dias_liquidacion', 14);

  const cents = (v: unknown) => Number(v ?? 0) / 100;
  const fee = (amount: number) => Math.round((amount * feePct / 100 + feeFixed) * 100) / 100;
  const settle = (iso: string) => new Date(new Date(iso).getTime() + settleDays * 86400000).toISOString();
  const base = { source: 'lemonsqueezy', fee_usd: 0, meta: { event: meta.event_name, test: !!meta.test_mode } };

  let event: EventInput | null = null;
  switch (meta.event_name) {
    case 'order_created': {
      // Las órdenes de suscripción se cuentan por subscription_payment_success; acá sólo ventas sueltas.
      const item = a.first_order_item as Record<string, unknown> | undefined;
      if (item?.subscription_id) break;
      const amount = cents(a.total_usd);
      const at = String(a.created_at);
      event = { ...base, external_id: `order-${data.id}`, type: 'one_time_sale', channel: 'tienda',
        plan: await planFor(db, businessId, item?.product_name), amount_usd: amount, fee_usd: fee(amount),
        occurred_at: at, settles_at: settle(at) };
      break;
    }
    case 'subscription_payment_success': {
      const amount = cents(a.total_usd);
      const at = String(a.created_at);
      const [sub] = await db.query<{ plan: string }>(
        'select plan from subscriptions where business_id = $1 and external_id = $2', [businessId, String(a.subscription_id)]);
      event = { ...base, external_id: `invoice-${data.id}`, type: 'subscription_payment', plan: sub?.plan,
        amount_usd: amount, fee_usd: fee(amount), occurred_at: at, settles_at: settle(at) };
      break;
    }
    case 'order_refunded':
    case 'subscription_payment_refunded': {
      const prefix = meta.event_name === 'order_refunded' ? 'order' : 'invoice';
      event = { ...base, external_id: `refund-${prefix}-${data.id}`, type: 'refund',
        amount_usd: cents(a.refunded_amount_usd ?? a.total_usd), refers_to: `${prefix}-${data.id}`,
        occurred_at: String(a.refunded_at ?? a.updated_at) };
      break;
    }
    case 'subscription_created':
    case 'subscription_updated':
    case 'subscription_cancelled':
    case 'subscription_expired': {
      const status = SUB_STATUS[String(a.status)] ?? 'active';
      const plan = await planFor(db, businessId, a.variant_name) ?? 'sin-plan';
      await db.query(
        `insert into subscriptions (business_id, external_id, plan, status, trial_started_at, started_at, canceled_at)
         values ($1,$2,$3,$4,$5,$6,$7)
         on conflict (business_id, external_id) do update set
           plan = excluded.plan, status = excluded.status,
           trial_started_at = coalesce(subscriptions.trial_started_at, excluded.trial_started_at),
           started_at = coalesce(subscriptions.started_at, excluded.started_at),
           canceled_at = excluded.canceled_at`,
        [businessId, data.id, plan, status,
         status === 'trial' ? a.created_at : null,
         status === 'active' ? (a.updated_at ?? a.created_at ?? null) : null,
         status === 'canceled' ? (a.ends_at ?? a.updated_at) : null]);
      return NextResponse.json({ status: 'subscription', state: status });
    }
  }

  if (!event) return NextResponse.json({ status: 'ignored', event: meta.event_name });
  return NextResponse.json({ status: await insertEvent(db, businessId, event) });
}
