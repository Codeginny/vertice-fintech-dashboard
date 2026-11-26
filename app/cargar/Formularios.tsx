'use client';

import { useActionState } from 'react';
import { cargarRapido, subirCsv, type Resultado } from './actions';

const input = 'mt-1 w-full rounded-lg border border-grafito-700 bg-grafito-950 px-3 py-2 text-white focus:border-marca focus:outline-none';
const boton = 'rounded-lg bg-marca px-4 py-2 font-medium text-white hover:bg-marca-profundo disabled:opacity-50';

const TIPOS: [string, string][] = [
  ['afiliado', 'Comisión de afiliado'], ['referido', 'Referido fintech'], ['venta', 'Venta suelta'],
  ['otro_ingreso', 'Otro ingreso'], ['costo_variable', 'Costo variable'], ['ads', 'Gasto en ads (del día)'],
  ['costo_fijo', 'Costo fijo mensual'], ['reembolso', 'Reembolso'],
];

function Mensaje({ r }: { r: Resultado }) {
  if (!r) return null;
  return (
    <div className={`mt-3 text-sm ${r.ok ? 'text-exito' : 'text-alerta'}`} role="status">
      <p>{r.mensaje}</p>
      {r.errores?.map(e => <p key={e} className="text-grafito-400">{e}</p>)}
    </div>
  );
}

export default function Formularios({ hoy }: { hoy: string }) {
  const [rapido, accionRapida, guardando] = useActionState(cargarRapido, null);
  const [csv, accionCsv, subiendo] = useActionState(subirCsv, null);

  return (
    <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
      <form action={accionRapida} className="rounded-xl border border-grafito-700 bg-grafito-900 p-5">
        <h2 className="font-medium text-white">Carga rápida</h2>
        <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <label className="col-span-2">Tipo
            <select name="tipo" className={input} defaultValue="afiliado">
              {TIPOS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
          <label>Monto (USD)<input name="monto_usd" inputMode="decimal" required placeholder="12,50" className={input} /></label>
          <label>Fecha<input name="fecha" type="date" required defaultValue={hoy} className={input} /></label>
          <label>Categoría / campaña<input name="categoria" placeholder="Amazon, Kits hogar…" className={input} /></label>
          <label>Canal / plataforma<input name="canal" placeholder="revendedora, meta…" className={input} /></label>
          <label className="col-span-2">Notas<input name="notas" className={input} /></label>
        </div>
        <button type="submit" disabled={guardando} className={`${boton} mt-4`}>{guardando ? 'Guardando…' : 'Guardar'}</button>
        <Mensaje r={rapido} />
      </form>

      <form action={accionCsv} className="rounded-xl border border-grafito-700 bg-grafito-900 p-5">
        <h2 className="font-medium text-white">Subir CSV</h2>
        <p className="mt-2 text-sm text-grafito-400">
          Columnas: <code className="text-grafito-200">fecha, tipo, categoria, monto_usd, canal, plan, id_externo, notas</code>.
          Fechas AAAA-MM-DD. Separador coma o punto y coma. Las filas repetidas no se suman dos veces.
        </p>
        <a href="/plantilla_eventos.csv" download className="mt-2 inline-block text-sm text-marca underline">Descargar plantilla</a>
        <input name="archivo" type="file" accept=".csv,text/csv" required className="mt-4 block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-grafito-700 file:px-3 file:py-2 file:text-white" />
        <button type="submit" disabled={subiendo} className={`${boton} mt-4`}>{subiendo ? 'Importando…' : 'Importar'}</button>
        <Mensaje r={csv} />
      </form>
    </div>
  );
}
