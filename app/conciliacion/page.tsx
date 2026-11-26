import { getDb } from '@/lib/db';
import { ESTADOS, type Estado, conciliar } from '@/lib/conciliacion';

export const dynamic = 'force-dynamic';

const usd = (v: number) => `USD ${v.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const fecha = (iso: string) => new Date(iso).toLocaleDateString('es-AR', { day: '2-digit', month: 'short' });

const COLOR: Record<Estado, string> = {
  pendiente: 'bg-grafito-700 text-grafito-200',
  liquidada: 'bg-exito/15 text-exito',
  atrasada: 'bg-alerta/15 text-alerta',
  reembolsada: 'bg-marca/20 text-marca-suave',
  contracargo: 'bg-peligro/15 text-peligro',
};

export default async function Conciliacion() {
  const db = await getDb();
  const [biz] = await db.query<{ id: number }>('select id from businesses order by id limit 1');
  if (!biz) return <main className="p-8">No hay negocios cargados.</main>;
  const { transacciones, payouts, excepciones, resumen } = await conciliar(db, biz.id);

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="text-2xl font-bold text-white">Conciliación</h1>
      <p className="mt-1 text-sm text-grafito-400">
        Cada cobro de la pasarela contra las liquidaciones que efectivamente llegaron.
      </p>

      <section className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5" aria-label="Estados">
        {(Object.keys(ESTADOS) as Estado[]).map(e => (
          <div key={e} className="rounded-xl border border-grafito-700 bg-grafito-900 p-4" title={ESTADOS[e].descripcion}>
            <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${COLOR[e]}`}>{ESTADOS[e].label}</span>
            <p className="mt-2 font-mono text-2xl text-white">{resumen[e].cantidad}</p>
            <p className="text-xs text-grafito-400">{usd(resumen[e].neto)} netos</p>
          </div>
        ))}
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-medium text-white">Excepciones para revisar ({excepciones.length})</h2>
        {excepciones.length === 0
          ? <p className="mt-2 text-sm text-exito">Todo conciliado.</p>
          : (
            <ul className="mt-3 space-y-2">
              {excepciones.map(x => (
                <li key={x.tipo + x.ref} className="rounded-xl border border-alerta/40 bg-alerta/5 p-4">
                  <div className="flex flex-wrap justify-between gap-2">
                    <p className="font-medium text-alerta">● {x.tipo} · <span className="font-mono text-sm">{x.ref}</span></p>
                    <p className="font-mono text-white">{usd(x.monto)}</p>
                  </div>
                  <p className="mt-1 text-sm text-grafito-200">{x.detalle}</p>
                </li>
              ))}
            </ul>
          )}
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-medium text-white">Liquidaciones (payouts)</h2>
        <div className="mt-3 overflow-x-auto rounded-xl border border-grafito-700">
          <table className="w-full text-sm">
            <thead className="bg-grafito-900 text-left text-grafito-400">
              <tr><th className="p-3">Payout</th><th className="p-3">Fecha</th><th className="p-3 text-right">Movimientos</th>
                <th className="p-3 text-right">Pagado</th><th className="p-3 text-right">Esperado</th><th className="p-3 text-right">Diferencia</th></tr>
            </thead>
            <tbody>
              {payouts.map(p => (
                <tr key={p.externalId} className="border-t border-grafito-800">
                  <td className="p-3 font-mono">{p.externalId}</td>
                  <td className="p-3">{fecha(p.paidAt)}</td>
                  <td className="p-3 text-right">{p.items}</td>
                  <td className="p-3 text-right font-mono">{usd(p.declared)}</td>
                  <td className="p-3 text-right font-mono">{usd(p.expected)}</td>
                  <td className={`p-3 text-right font-mono ${p.diff === 0 ? 'text-exito' : 'text-alerta'}`}>{p.diff === 0 ? 'OK' : usd(p.diff)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-medium text-white">Últimas transacciones</h2>
        <div className="mt-3 overflow-x-auto rounded-xl border border-grafito-700">
          <table className="w-full text-sm">
            <thead className="bg-grafito-900 text-left text-grafito-400">
              <tr><th className="p-3">ID</th><th className="p-3">Fecha</th><th className="p-3">Tipo</th>
                <th className="p-3 text-right">Bruto</th><th className="p-3 text-right">Comisión</th><th className="p-3">Estado</th><th className="p-3">Payout</th></tr>
            </thead>
            <tbody>
              {transacciones.slice(0, 25).map(t => (
                <tr key={t.externalId} className="border-t border-grafito-800">
                  <td className="p-3 font-mono">{t.externalId}</td>
                  <td className="p-3">{fecha(t.occurredAt)}</td>
                  <td className="p-3">{t.type === 'subscription_payment' ? `Suscripción ${t.plan ?? ''}` : 'Venta'}</td>
                  <td className="p-3 text-right font-mono">{usd(t.amount)}</td>
                  <td className="p-3 text-right font-mono text-grafito-400">{usd(t.fee)}</td>
                  <td className="p-3"><span className={`rounded-full px-2 py-0.5 text-xs font-medium ${COLOR[t.estado]}`}>{ESTADOS[t.estado].label}</span></td>
                  <td className="p-3 font-mono text-grafito-400">{t.payout ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
