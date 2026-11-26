import Link from 'next/link';

const PASOS = [
  ['01', 'Conectás los cobros', 'La pasarela avisa cada pago por webhook firmado. Lo demás (afiliados, ads, costos) se carga en un formulario o un CSV.'],
  ['02', 'Vértice concilia', 'Cruza cada cobro con lo que la pasarela liquidó y marca lo que falta, lo atrasado y lo que no cierra.'],
  ['03', 'Las reglas deciden', 'Un motor de reglas explicables te dice qué hacer hoy: pausar una campaña, cuidar la caja o avanzar.'],
  ['04', 'Simulás antes de actuar', 'Movés precio, churn o inversión y ves el impacto en el neto y en tus metas antes de tocar nada.'],
];

const PANTALLAS = [
  ['/hoy', 'Hoy', 'Semáforo, meta de facturación del día y caja contra rentabilidad.'],
  ['/conciliacion', 'Conciliación', 'Estados de cada transacción, payouts y excepciones.'],
  ['/reglas', 'Reglas', 'Los umbrales del motor, editables y con su explicación.'],
  ['/metas', 'Metas', 'Cuánto falta y para cuándo, con el ritmo real del negocio.'],
  ['/simulador', 'Simulador', '¿Qué pasa si subo el precio o duplico la inversión en ads?'],
  ['/cargar', 'Cargar', 'Formulario rápido y CSV para lo que no llega solo.'],
];

export default function Bienvenida() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-12">
      <section className="grid items-center gap-10 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-grafito-700 px-3 py-1 text-xs text-grafito-400">
            <span className="h-2 w-2 rounded-full bg-marca" /> Demo con datos simulados · negocio ficticio «Faro Kits»
          </p>
          <h1 className="mt-5 text-4xl font-bold leading-tight text-white sm:text-5xl">
            Los números de tu negocio, <span className="text-marca">convertidos en decisiones.</span>
          </h1>
          <p className="mt-5 text-lg text-grafito-400">
            Vértice es un tablero para negocios digitales que cobran suscripciones y ventas por pasarela.
            Concilia los cobros, calcula el punto de equilibrio del día y explica con reglas claras qué conviene hacer.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/hoy" className="rounded-full bg-marca px-6 py-3 font-medium text-white hover:bg-marca-profundo">Entrar a la demo</Link>
            <Link href="/conciliacion" className="rounded-full border border-grafito-700 px-6 py-3 text-white hover:border-marca">Ver conciliación</Link>
          </div>
        </div>
        <Ilustracion />
      </section>

      <section className="mt-16 grid gap-4 sm:grid-cols-3">
        {[
          ['Qué es', 'Un tablero de decisiones financieras: rentabilidad, caja, conciliación y metas en un solo lugar.'],
          ['Para quién', 'Fundadores y equipos chicos de productos digitales que cobran en USD por Lemon Squeezy, Stripe o Paddle.'],
          ['Cómo se usa', 'Entrás a «Hoy», leés el semáforo y seguís la acción que propone. Cada alerta dice por qué se activó.'],
        ].map(([t, d]) => (
          <div key={t} className="rounded-3xl border border-grafito-700 bg-grafito-900 p-6">
            <h2 className="text-lg font-semibold text-white">{t}</h2>
            <p className="mt-2 text-sm text-grafito-400">{d}</p>
          </div>
        ))}
      </section>

      <section className="mt-16">
        <h2 className="text-2xl font-bold text-white">Cómo funciona</h2>
        <ol className="mt-6 grid gap-4 sm:grid-cols-2">
          {PASOS.map(([n, t, d]) => (
            <li key={n} className="rounded-3xl border border-grafito-700 bg-grafito-900 p-6">
              <span className="font-mono text-sm text-marca">{n}</span>
              <p className="mt-2 font-semibold text-white">{t}</p>
              <p className="mt-1 text-sm text-grafito-400">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-16">
        <h2 className="text-2xl font-bold text-white">Pantallas</h2>
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {PANTALLAS.map(([href, t, d]) => (
            <Link key={href} href={href} className="group rounded-2xl border border-grafito-700 bg-grafito-900 p-5 hover:border-marca">
              <p className="font-semibold text-white group-hover:text-marca">{t} →</p>
              <p className="mt-1 text-sm text-grafito-400">{d}</p>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}

// Ilustración: el vértice como punto donde convergen ingresos y costos.
function Ilustracion() {
  return (
    <svg viewBox="0 0 400 300" className="w-full" role="img" aria-label="Líneas de ingresos y costos que convergen en un punto de decisión">
      <defs>
        <radialGradient id="brillo" cx="50%" cy="30%" r="50%">
          <stop offset="0%" stopColor="#6d5dfc" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#6d5dfc" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x="0" y="0" width="400" height="300" rx="28" fill="#18181f" stroke="#2a2a35" />
      <circle cx="200" cy="95" r="120" fill="url(#brillo)" />
      {[0, 1, 2, 3].map(i => (
        <line key={i} x1="40" x2="360" y1={250 - i * 45} y2={250 - i * 45} stroke="#2a2a35" strokeDasharray="4 6" />
      ))}
      <path d="M40 250 C 110 240, 150 160, 200 95" fill="none" stroke="#2bd49a" strokeWidth="5" strokeLinecap="round" />
      <path d="M360 250 C 290 240, 250 160, 200 95" fill="none" stroke="#6d5dfc" strokeWidth="5" strokeLinecap="round" />
      <circle cx="200" cy="95" r="11" fill="#f5f5f7" />
      <rect x="226" y="62" width="128" height="40" rx="20" fill="#101014" stroke="#6d5dfc" />
      <text x="290" y="87" textAnchor="middle" fill="#f5f5f7" fontSize="13" fontFamily="Inter">Punto de equilibrio</text>
      <text x="48" y="232" fill="#2bd49a" fontSize="12" fontFamily="Inter">Ingresos</text>
      <text x="352" y="232" textAnchor="end" fill="#9a9aab" fontSize="12" fontFamily="Inter">Costos</text>
    </svg>
  );
}
