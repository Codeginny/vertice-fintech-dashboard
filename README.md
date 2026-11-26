<p align="center"><img src="public/logo.svg" width="72" alt="Vértice" /></p>

# Vértice

**Los números de tu negocio, convertidos en decisiones.** Vértice es un tablero para negocios digitales que cobran suscripciones y ventas por pasarela. Concilia cada cobro con lo que la pasarela liquidó, calcula cuánto hay que vender hoy para no perder dinero y explica con reglas claras qué conviene hacer.

> Demo con datos **simulados**: el negocio «Faro Kits», sus ventas, personas y sprints son ficticios. El producto y sus reglas funcionan de verdad.

![Semáforo con alertas explicadas](docs/capturas/anotadas/p01-semaforo.png)

## Qué hace
| Pantalla | Para qué |
|---|---|
| **Hoy** | Semáforo de 7 reglas explicables, meta de facturación del día y caja contra rentabilidad. |
| **Conciliación** | Estado de cada transacción, payouts contra movimientos y excepciones para reclamar. |
| **Reglas** | Umbrales del motor de reglas, editables sin tocar código. |
| **Metas** | Cuánto falta y para cuándo, con el ritmo real del negocio. |
| **Simulador** | «¿Qué pasa si…?» con precio, churn, ads y costos. |
| **Cargar** | Formulario rápido y CSV para lo que no llega por la pasarela. |

![Excepciones de conciliación](docs/capturas/anotadas/p02-excepciones.png)

## Cómo está hecho
- **Next.js 15 + React 19** (Server Components y Server Actions), **TypeScript**, **Tailwind CSS 4**.
- **PostgreSQL**: PGlite embebido en desarrollo y cualquier Postgres o Supabase con `DATABASE_URL`.
- **Ingesta confiable:** webhook de Lemon Squeezy con firma HMAC-SHA256, API con API key guardada como hash, idempotencia por `(pasarela, id externo)` y reembolsos que revierten el cobro original.
- **Estados derivados:** el estado de una transacción se calcula a partir de los eventos y nunca queda desfasado.

![Payouts conciliados al centavo](docs/capturas/anotadas/f02-payouts.png)

## Correrlo
```bash
npm install
cp .env.example .env
npm run seed   # base local con el negocio ficticio (con el servidor apagado)
npm run dev    # http://localhost:4310
```

### Enviar un evento
```bash
curl -X POST localhost:4310/api/events -H 'x-api-key: demo-vertice-local' -H 'content-type: application/json' \
  -d '{"external_id":"pago-123","type":"subscription_payment","plan":"pro","amount_usd":20,"fee_usd":1.5,"occurred_at":"2026-11-25T15:00:00Z"}'
```
Un `external_id` repetido responde `duplicate`. Acepta listas de hasta 500 eventos.

### Webhook de Lemon Squeezy
URL `/api/webhooks/lemonsqueezy` con el signing secret de `LEMONSQUEEZY_WEBHOOK_SECRET`. Eventos: `order_created`, `order_refunded`, `subscription_created`, `subscription_updated`, `subscription_cancelled`, `subscription_expired`, `subscription_payment_success` y `subscription_payment_refunded`. Comisiones y días de liquidación se ajustan en la tabla `rules`.

### Carga por CSV
Plantilla en `plantillas/plantilla_eventos.csv`. Tipos: `suscripcion`, `venta`, `afiliado`, `referido`, `otro_ingreso`, `reembolso`, `contracargo`, `costo_variable`, `costo_fijo` y `ads`. Subir el mismo archivo dos veces no duplica nada.

## Documentación
- [Producto](docs/01-producto/README.md): problema, discovery, slicing, [Definition of Ready](docs/01-producto/definition-of-ready.md), [historias en Gherkin](docs/01-producto/historias.md) y [requerimientos no funcionales](docs/01-producto/requerimientos-no-funcionales.md).
- [Gestión](docs/05-gestion/README.md): sprints, [backlog importable en Jira](docs/05-gestion/backlog-jira.csv), Change Failure Rate y varianza de estimación.
- [Capturas anotadas](docs/capturas/anotadas/): se regeneran con `node scripts/anotar.mjs` con el servidor corriendo.

## Autoría
Virginia Alejandra Ponce.
