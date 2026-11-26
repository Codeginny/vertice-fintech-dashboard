import { createHash } from 'node:crypto';
import { z } from 'zod';
import type { Db } from './db';

export const EVENT_TYPES = [
  'subscription_payment', 'one_time_sale', 'affiliate_commission',
  'fintech_referral', 'other_income', 'refund', 'chargeback', 'variable_cost',
] as const;

export const EventInput = z.object({
  source: z.string().min(1).max(40).default('api'),
  external_id: z.string().min(1).max(200),
  type: z.enum(EVENT_TYPES),
  channel: z.string().max(60).optional(),
  plan: z.string().max(60).optional(),
  amount_usd: z.number().nonnegative(),
  fee_usd: z.number().nonnegative().default(0),
  occurred_at: z.string().datetime({ offset: true }),
  settles_at: z.string().datetime({ offset: true }).optional(),
  refers_to: z.string().max(200).optional(),
  meta: z.record(z.string(), z.unknown()).default({}),
});
export type EventInput = z.infer<typeof EventInput>;

export const hashKey = (key: string) => createHash('sha256').update(key).digest('hex');

export async function businessForKey(db: Db, key: string | null): Promise<number | null> {
  if (!key) return null;
  const rows = await db.query<{ business_id: number }>(
    'select business_id from api_keys where key_hash = $1 and active', [hashKey(key)]);
  return rows[0]?.business_id ?? null;
}

// Devuelve 'created' o 'duplicate': un mismo (source, external_id) nunca suma dos veces.
export async function insertEvent(db: Db, businessId: number, e: EventInput) {
  const rows = await db.query<{ id: number }>(
    `insert into events (business_id, source, external_id, type, channel, plan, amount_usd,
       fee_usd, occurred_at, settles_at, refers_to, meta)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
     on conflict (business_id, source, external_id) do nothing
     returning id`,
    [businessId, e.source, e.external_id, e.type, e.channel ?? null, e.plan ?? null,
     e.amount_usd, e.fee_usd, e.occurred_at, e.settles_at ?? e.occurred_at,
     e.refers_to ?? null, JSON.stringify(e.meta)]);
  return rows.length ? 'created' as const : 'duplicate' as const;
}
