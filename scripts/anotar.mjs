// Capturas anotadas para el caso de estudio (mismo método que Pulso): un recorte con zoom de una
// zona de la pantalla real, con etiquetas numeradas a la derecha (índigo = funciona, ámbar = mejorar).
// Uso: con `npm run dev` corriendo, `node scripts/anotar.mjs [carpeta-salida] [nombre]`.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

const BASE = process.env.BASE_URL ?? 'http://localhost:4310';
const OUT = process.argv[2] ?? 'docs/capturas/anotadas';
const SOLO = process.argv[3];
mkdirSync(OUT, { recursive: true });

// A 560 px el contenido se acomoda en una columna: los recortes quedan angostos y se agrandan sin perder nitidez.
const ESCRITORIO = { width: 560, height: 900 };
const MEDIO = { width: 820, height: 900 };
const CELULAR = { width: 390, height: 844 };

const seccion = (titulo) => ({ s: `section:has(h2:text-is("${titulo}"))` });
const senal = (texto) => ({ s: `section[aria-label="Semáforo"] > div:has-text("${texto}")` });
const csv = 'fecha;tipo;categoria;monto_usd;canal\n2026-11-24;afiliado;Amazon;12,40;directo\n2026-11-24;ads;Kits hogar;7,50;meta\n2026-02-30;venta;Kit;9;\n2026-11-24;regalo;x;5;';

// zona: elementos que abarca el recorte; notas: s = selector | t = texto; n = índice (-1 = último);
// en = punto de la flecha ('arriba', 'abajo', 'centro', 'izquierda'; derecha por defecto); alerta = para mejorar.
const CAPTURAS = [
  // 1. Producto
  {
    nombre: 'p01-semaforo', ruta: '/hoy',
    zona: [senal('Pausá o revisá'), senal('Cada cliente')], margen: 14,
    notas: [
      { t: 'Pausá o revisá', label: 'La alerta dice qué hacer, no sólo qué pasó' },
      { s: 'section[aria-label="Semáforo"] p:has-text("Por qué")', n: 0, label: 'Y por qué se activó, con los números de la regla: la hipótesis H3 hecha pantalla' },
      { t: 'Cada cliente te cuesta', label: 'Las más graves van primero: el orden también es una decisión de producto' },
    ],
  },
  {
    nombre: 'p02-excepciones', ruta: '/conciliacion',
    zona: [{ t: 'Excepciones para revisar' }, { s: 'li:has-text("Cobro sin liquidar")', n: 1 }], margen: 12,
    notas: [
      { t: 'Excepciones para revisar', label: 'La conciliación termina en una lista de cosas para reclamar' },
      { s: 'li:has-text("Cobro sin liquidar")', n: 0, label: 'Cobros vencidos que no llegaron en ningún payout' },
      { t: /Reclamar a la pasarela/, n: 1, label: 'Cada una dice qué hacer: acá, reclamar a la pasarela' },
    ],
  },

  // 2. Diseño
  {
    nombre: 'd01-bienvenida', ruta: '/',
    zona: [{ s: 'main p.inline-flex' }, { s: 'main h1' }, { s: 'main a:has-text("Entrar a la demo")' }], margen: 18,
    notas: [
      { s: 'main p.inline-flex', label: 'Lo primero que se lee: es una demo y los datos son simulados' },
      { s: 'main h1 span', label: 'La promesa en una línea, con la parte importante en el color de marca' },
      { t: 'Vértice es un tablero', label: 'Qué es y para quién, en dos líneas' },
      { t: 'Entrar a la demo', en: 'abajo', label: 'Una sola acción principal' },
    ],
  },
  {
    nombre: 'd02-estados', ruta: '/conciliacion',
    zona: [{ s: 'section[aria-label="Estados"]' }], margen: 12,
    notas: [
      { t: 'Liquidada', exacto: true, label: 'Cada estado tiene su color, siempre con su nombre escrito: el naranja queda para lo que pide acción' },
      { t: /^USD 5\./, label: 'Cantidad y monto neto: lo que importa para conciliar es el dinero' },
      { t: 'Reembolsada', exacto: true, label: 'Un cobro reembolsado no desaparece: queda visible con su reversión' },
    ],
  },
  {
    nombre: 'd03-reglas', ruta: '/reglas',
    zona: [{ s: 'main ul > li', n: 0 }, { s: 'main ul > li', n: 3 }], margen: 12,
    notas: [
      { s: 'main ul > li p', n: 0, label: 'Cada umbral se explica con palabras de negocio' },
      { s: 'main ul > li', n: 2, label: 'Se edita en el lugar: el semáforo se recalcula con el valor nuevo' },
      { s: 'main ul > li code', n: 0, label: 'La clave técnica queda visible pero en segundo plano' },
    ],
  },
  {
    nombre: 'd04-celular', ruta: '/hoy', viewport: CELULAR,
    zona: [{ s: 'section[aria-label="Semáforo"] > div', n: 0 }, { s: 'section[aria-label="Semáforo"] > div', n: 1 }], margen: 12,
    notas: [
      { s: 'nav', en: 'abajo', label: 'El menú se desliza de costado en el teléfono' },
      { s: 'section[aria-label="Semáforo"] > div', n: 0, label: 'Las alertas se apilan a todo el ancho' },
    ],
  },

  // 3. Full-Stack
  {
    nombre: 'f01-cargar-csv', ruta: '/cargar',
    accion: async (page) => {
      await page.locator('input[type=file]').setInputFiles({ name: 'prueba.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) });
      await page.getByRole('button', { name: 'Importar' }).click();
      await page.getByText(/filas:/).waitFor();
    },
    zona: [{ s: 'form', n: 1 }], margen: 12,
    notas: [
      { t: 'Separador coma o punto y coma', label: 'Acepta el CSV de Excel en castellano, con punto y coma' },
      { t: /filas:/, label: 'Resultado por fila: nuevas, repetidas y con error' },
      { t: /Fila 4/, alerta: true, label: 'El error dice qué fila y por qué, en palabras de negocio' },
    ],
  },
  {
    nombre: 'f02-payouts', ruta: '/conciliacion',
    zona: [seccion('Liquidaciones (payouts)')], margen: 10, alto: 260, viewport: MEDIO,
    notas: [
      { t: 'OK', exacto: true, n: 0, label: 'Lo esperado se calcula en SQL (cobros netos menos reembolsos) y concilia al centavo: numeric(12,2), nunca float' },
      { s: 'td.text-alerta', label: 'La diferencia se marca sola, con el monto que falta' },
    ],
  },

  // 4. Datos
  {
    nombre: 'da01-equilibrio', ruta: '/hoy',
    zona: [{ s: 'section:has(span:text-is("Equilibrio del mes"))' }, { s: 'section:has-text("Caja disponible")' }], margen: 12,
    notas: [
      { s: 'section:has(span:text-is("Equilibrio del mes")) .font-mono', label: 'El equilibrio usa el margen de contribución real del mes' },
      { t: 'Margen de contribución', label: 'Costos fijos prorrateados por los días reales del mes' },
      { t: 'Caja disponible', label: 'Ganado no es lo mismo que disponible: depende de la fecha de liquidación' },
    ],
  },
  {
    nombre: 'da02-simulador', ruta: '/simulador',
    accion: async (page) => {
      await page.locator('input[type=range]').nth(3).fill('100');
    },
    zona: [{ s: 'main section', n: 1 }], margen: 10,
    notas: [
      { t: 'Neto del próximo mes', label: 'Duplicar los ads baja el neto del primer mes…' },
      { t: 'Neto dentro de 12 meses', label: '…lo triplica en un año…' },
      { t: /^Meta:/, label: '…y adelanta la meta dos meses' },
      { t: 'Supuestos', en: 'abajo', label: 'Los supuestos quedan a la vista: churn, altas por mes y CPA' },
    ],
  },
  {
    nombre: 'da03-metas', ruta: '/metas',
    zona: [seccion('Año sabático')], margen: 10,
    notas: [
      { t: 'Fecha estimada', label: 'Misma proyección que el simulador: una sola fuente' },
      { t: /durante 3 meses/, alerta: true, label: 'Para estar «Listo» faltan meses con neto suficiente' },
      { t: /USD 1\.800 \/ USD/, label: 'Progreso contra costos únicos más colchón' },
    ],
  },
];

function locator(page, nota) {
  const loc = nota.s ? page.locator(nota.s) : page.getByText(nota.t, { exact: Boolean(nota.exacto) });
  return nota.n === -1 ? loc.last() : loc.nth(nota.n ?? 0);
}

async function rect(page, nota) {
  const handle = await locator(page, nota).elementHandle({ timeout: 4000 }).catch(() => null);
  if (!handle) return null;
  return handle.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height };
  });
}

const ANCHO_IMAGEN = 620;
const ANCHO_ETIQUETA = 360;

async function componer(browser, png, clip, notas, file) {
  const k = Math.min(1.6, ANCHO_IMAGEN / clip.width);
  const pad = 40;
  const imgW = clip.width * k;
  const imgH = clip.height * k;
  const lx = pad + imgW + 70;
  const W = Math.ceil(lx + ANCHO_ETIQUETA + pad);
  const pts = notas.map((n) => {
    const cx = n.x - clip.x;
    const cy = n.y - clip.y;
    let tx = cx + n.w + 8;
    let ty = cy + n.h / 2;
    if (n.en === 'arriba') [tx, ty] = [cx + n.w / 2, cy - 8];
    if (n.en === 'abajo') [tx, ty] = [cx + n.w / 2, cy + n.h + 8];
    if (n.en === 'centro') [tx, ty] = [cx + n.w / 2, cy + n.h / 2];
    tx = pad + Math.max(4, Math.min(clip.width - 4, tx)) * k;
    ty = pad + Math.max(4, Math.min(clip.height - 4, ty)) * k;
    return { label: n.label, color: n.alerta ? '#F59E0B' : '#6D5DFC', tx, ty };
  });
  // Numeradas de arriba hacia abajo, en el orden en que se leen.
  pts.sort((a, b) => a.ty - b.ty).forEach((p, i) => (p.i = i + 1));
  console.log(pts.map((p) => `    ${p.i}. ${p.label}`).join('\n'));
  const page = await browser.newPage({ viewport: { width: W, height: 400 }, deviceScaleFactor: 2 });
  await page.setContent(`<!doctype html><html><head><style>
    body{margin:0;width:${W}px;background:linear-gradient(135deg,#F3F1FF,#E9E6FF);font-family:Inter,system-ui,sans-serif;position:relative}
    img{position:absolute;left:${pad}px;top:${pad}px;width:${imgW}px;border-radius:18px;box-shadow:0 20px 50px rgba(75,59,214,.30),0 0 0 1px rgba(109,93,252,.35)}
    .tag{position:absolute;left:${lx}px;width:${ANCHO_ETIQUETA}px;box-sizing:border-box;display:flex;align-items:flex-start;gap:12px;padding:14px 18px;border-radius:20px;color:#fff;font-weight:600;font-size:22px;line-height:1.3;box-shadow:0 8px 20px rgba(15,23,42,.18)}
    .n{flex:none;width:32px;height:32px;border-radius:50%;background:#fff;display:grid;place-items:center;font-size:18px;font-weight:800}
    svg{position:absolute;left:0;top:0;overflow:visible}
  </style></head><body>
    <img src="data:image/png;base64,${png.toString('base64')}" />
    ${pts.map((p) => `<div class="tag" style="background:${p.color}"><span class="n" style="color:${p.color}">${p.i}</span><span>${p.label}</span></div>`).join('')}
    <svg id="flechas"></svg>
  </body></html>`);
  // Etiquetas apiladas a la altura de su punto, sin superponerse (con su alto real).
  await page.evaluate(({ pts, pad, imgH, lx }) => {
    const tags = [...document.querySelectorAll('.tag')];
    const orden = pts.map((p, i) => ({ ...p, el: tags[i] })).sort((a, b) => a.ty - b.ty);
    let piso = pad;
    for (const p of orden) {
      const h = p.el.offsetHeight;
      p.top = Math.max(piso, p.ty - h / 2);
      p.el.style.top = `${p.top}px`;
      p.sy = p.top + Math.min(h / 2, 30);
      piso = p.top + h + 16;
    }
    const H = Math.ceil(Math.max(pad * 2 + imgH, piso + pad - 16));
    document.body.style.height = `${H}px`;
    const svg = document.getElementById('flechas');
    svg.setAttribute('width', document.body.offsetWidth);
    svg.setAttribute('height', H);
    svg.innerHTML = orden
      .map((p) => {
        const sx = lx - 4;
        const mx = (sx + p.tx) / 2;
        return `<path d="M${sx},${p.sy} C${mx},${p.sy} ${mx},${p.ty} ${p.tx},${p.ty}" stroke="${p.color}" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="${p.tx}" cy="${p.ty}" r="9" fill="${p.color}" stroke="#fff" stroke-width="3"/>`;
      })
      .join('');
  }, { pts, pad, imgH, lx });
  const alto = await page.evaluate(() => document.body.offsetHeight);
  await page.setViewportSize({ width: W, height: alto });
  await page.screenshot({ path: file });
  await page.close();
}

const browser = await chromium.launch({ args: ['--lang=es-AR'] });
for (const cap of CAPTURAS) {
  if (SOLO && cap.nombre !== SOLO) continue;
  const ctx = await browser.newContext({ viewport: cap.viewport ?? ESCRITORIO, deviceScaleFactor: 2, locale: 'es-AR' });
  const page = await ctx.newPage();
  await page.goto(cap.url ?? BASE + cap.ruta, { waitUntil: 'networkidle' });
  await page.waitForTimeout(cap.espera ?? 800);
  if (cap.accion) {
    await cap.accion(page);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(700);
  }
  await page.evaluate(() => scrollTo(0, 0));
  let clip = cap.clip;
  if (cap.zona) {
    const rs = [];
    for (const z of cap.zona) {
      const r = await rect(page, z);
      if (!r) throw new Error(`${cap.nombre}: no encontré la zona ${z.s ?? z.t}`);
      rs.push(r);
    }
    const m = cap.margen ?? 16;
    const x = Math.min(...rs.map((r) => r.x)) - m;
    const y = Math.min(...rs.map((r) => r.y)) - m;
    const x2 = Math.max(...rs.map((r) => r.x + r.w)) + m;
    const y2 = Math.max(...rs.map((r) => r.y + r.h)) + m;
    clip = { x: Math.max(0, x), y: Math.max(0, y), width: Math.min(cap.ancho ?? Infinity, x2 - x), height: Math.min(cap.alto ?? Infinity, y2 - y) };
  }
  clip = { x: Math.round(clip.x), y: Math.round(clip.y), width: Math.round(clip.width), height: Math.round(clip.height) };
  const notas = [];
  for (const n of cap.notas) {
    const r = await rect(page, n);
    if (r) notas.push({ ...n, ...r });
    else console.warn('  sin elemento:', cap.nombre, n.label);
  }
  const png = await page.screenshot({ clip, fullPage: true });
  await componer(browser, png, clip, notas, join(OUT, `${cap.nombre}.png`));
  console.log('ok', cap.nombre, `${notas.length}/${cap.notas.length}`, `${clip.width}×${clip.height}`);
  await ctx.close();
}
await browser.close();
