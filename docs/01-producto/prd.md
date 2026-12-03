# PRD · Vértice v1 (una página)

> El negocio «Faro Kits», las personas y las entrevistas son **simulados**. Las métricas de la sección 6 se calcularon sobre un dataset público real (ver [metricas.md](metricas.md)).

| | |
|---|---|
| **Producto** | Vértice, tablero de decisiones financieras para negocios digitales que cobran por pasarela |
| **Responsable** | Virginia Ponce (producto, diseño y desarrollo) |
| **Estado** | v1 construida y funcionando en local · deploy pendiente |

## 1. Problema
Quien cobra por pasarela ve ventas, pero no sabe cuánto dinero le queda después de comisiones, reembolsos y liquidaciones. Cruza a mano el panel de la pasarela con el banco cada quincena (40 min por payout, simulado) y decide sobre publicidad sin conocer su margen.

## 2. Objetivo
Que la fundadora sepa **cada mañana, en menos de un minuto**, si el negocio gana dinero hoy y qué tiene que hacer, con cada número trazable hasta su cobro de origen.

## 3. Usuarios
Fundadora (¿vamos bien?), operaciones y finanzas (¿llegó todo lo cobrado?), marketing (¿qué campaña apago?).

## 4. Alcance v1
| Incluye | No incluye (v2) |
|---|---|
| Ingesta por webhook firmado, API, formulario y CSV, sin duplicados | Stripe y Paddle |
| Estados derivados de cada transacción y conciliación de payouts | Contracargos con plazo de disputa |
| Motor de reglas explicables con umbrales editables | Multi-moneda ARS/USD |
| Punto de equilibrio diario, metas y simulador «¿qué pasa si…?» | Cierre diario automático por cron |

## 5. Requisitos clave
- Ningún cobro suma dos veces, aunque la pasarela reintente (idempotencia por `(negocio, pasarela, id externo)`).
- Un reembolso apunta a su cobro original y resta el día en que ocurre.
- Cada alerta muestra por qué se activó, con los números que la dispararon.
- Requerimientos no funcionales de dinero: ver [requerimientos-no-funcionales.md](requerimientos-no-funcionales.md).

## 6. Métricas de éxito
**North Star:** ingreso neto conciliado del mes. KPIs y guardarraíles en el [árbol de métricas](metricas.md).

| Métrica | Meta v1 |
|---|---|
| Payouts conciliados sin intervención | ≥ 95 % |
| Tiempo de cierre de una quincena | de 40 min a < 5 min |
| Días por semana que se abre «Hoy» | ≥ 4 |
| Cobros duplicados | 0 (guardarraíl) |

## 7. Riesgos y supuestos
| Riesgo | Mitigación |
|---|---|
| La pasarela cambia el formato del webhook | Validación con Zod y registro del cuerpo crudo rechazado |
| Una alerta mal calibrada genera desconfianza | Umbrales editables y gasto mínimo antes de juzgar una campaña |
| El usuario no carga gastos y el equilibrio da mal | Carga rápida de 3 campos y CSV con plantilla |

## 8. Historias y backlog
[Historias con Gherkin](historias.md) · [Backlog priorizado con RICE](backlog-rice.md) · [Definition of Ready](definition-of-ready.md)
