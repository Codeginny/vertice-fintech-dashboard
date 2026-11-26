import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { EventInput, businessForKey, insertEvent } from '@/lib/events';

export async function POST(req: Request) {
  const db = await getDb();
  const businessId = await businessForKey(db, req.headers.get('x-api-key'));
  if (!businessId) return NextResponse.json({ error: 'API key inválida' }, { status: 401 });

  let body: unknown;
  try { body = await req.json(); } catch {
    return NextResponse.json({ error: 'JSON inválido' }, { status: 400 });
  }

  // Acepta un evento o una lista.
  const items = Array.isArray(body) ? body : [body];
  if (items.length > 500) return NextResponse.json({ error: 'Máximo 500 eventos' }, { status: 413 });

  const results = [];
  for (const item of items) {
    const parsed = EventInput.safeParse(item);
    if (!parsed.success) {
      results.push({ status: 'invalid', issues: parsed.error.issues.map(i => `${i.path.join('.')}: ${i.message}`) });
      continue;
    }
    results.push({ external_id: parsed.data.external_id, status: await insertEvent(db, businessId, parsed.data) });
  }
  const anyInvalid = results.some(r => r.status === 'invalid');
  return NextResponse.json({ results }, { status: anyInvalid && results.length === 1 ? 422 : 200 });
}
