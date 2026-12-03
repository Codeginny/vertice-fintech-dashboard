# 1. Producto

> El negocio ("Faro Kits"), las personas y las entrevistas son **simulados**. El producto y sus reglas están construidos y andan.

## El problema
Un negocio digital chico cobra suscripciones y ventas sueltas por una pasarela (Lemon Squeezy), suma comisiones de afiliados y paga publicidad. Los números existen, pero están en cuatro lugares: el panel de la pasarela, el banco, la cuenta de anuncios y una planilla. Tres preguntas quedan sin respuesta:

1. **¿Cuánto tengo que vender hoy para no perder dinero este mes?**
2. **¿Llegó todo lo que la pasarela cobró?** El cobro no es plata en el banco: la pasarela liquida cada 15 días, descuenta comisiones y reembolsos, y a veces se atrasa o paga de menos.
3. **¿Qué hago con esto?** ¿Pauso una campaña? ¿Me alcanza la caja? ¿Ya puedo invertir?

## Personas (simuladas)
| Persona | Pregunta | Hoy |
|---|---|---|
| Sofía, fundadora | «¿Vamos bien este mes?» | Lo calcula el domingo a la noche en una planilla. |
| Diego, operaciones y finanzas | «¿Por qué el payout no coincide con las ventas?» | Cruza a mano el CSV de la pasarela con el extracto bancario. |
| Agustina, marketing | «¿Qué campaña apago?» | Mira el ROAS en Meta, sin el margen real del negocio. |

## Discovery (dual track)
| Hipótesis | Riesgo | Cómo se validó |
|---|---|---|
| H1. Una meta diaria de facturación cambia decisiones de todos los días. | Negocio | Prototipo de la pantalla Hoy con 5 fundadores (simulado): 4 dijeron que la mirarían a diario. |
| H2. La conciliación automática ahorra la tarde de cierre de cada quincena. | Transaccional | Se midió el tiempo de cruzar un payout a mano: 40 min (simulado). En Vértice, 0. |
| H3. Una alerta sólo genera confianza si explica por qué se activó. | Adopción | Prueba de 2 versiones del semáforo: con «por qué» la entendieron 5 de 5; sin él, 2 de 5 (simulado). |
| H4. Los reembolsos y contracargos tienen que revertir el cobro original, no restar «en general». | Regulatorio y contable | Revisión con un contador (simulada): un reembolso sin referencia rompe la trazabilidad. |

## Slicing
El backlog se cortó en **slices verticales**: cada una entrega valor de punta a punta (datos, regla y pantalla), no capas sueltas. Ver [backlog.md](backlog.md).

| Slice | Valor que entrega |
|---|---|
| S1. Un cobro entra y se ve | Un evento por API llega a la pantalla Hoy. |
| S2. El mismo cobro no suma dos veces | Idempotencia por `(source, external_id)`. |
| S3. Punto de equilibrio del día | La meta diaria se recalcula con lo vendido. |
| S4. Webhook firmado de la pasarela | Los cobros reales entran solos y con la firma verificada. |
| S5. Reembolso que revierte | El reembolso apunta al cobro y cambia su estado. |
| S6. Semáforo explicable | 7 reglas con su porqué y umbrales configurables. |
| S7. Conciliación de payouts | Cobros contra liquidaciones con sus excepciones. |
| S8. Metas y simulador | Proyección única para las dos pantallas. |
| S9. Carga manual y CSV | Lo que no llega por la pasarela. |

## Calidad de entrada
- [Definition of Ready](definition-of-ready.md): el filtro antes de que una historia pase a desarrollo.
- [Historias con criterios de aceptación](historias.md), en Gherkin.
- [PRD de una página](prd.md) · [Backlog v2 priorizado con RICE](backlog-rice.md) · [Árbol de métricas con datos reales](metricas.md).
- [Requerimientos no funcionales](requerimientos-no-funcionales.md): reintentos, reversiones y saldos.

## Qué quedó afuera y por qué
- **IA para explicar los números:** las reglas fijas se pueden auditar; un modelo de lenguaje, no. Queda para la V2, sólo como resumen.
- **Conexión directa con la API de Meta o Google Ads:** el gasto se carga por CSV. La integración cuesta mucho y la regla ya funciona con datos cargados.
- **Multiusuario y permisos:** la demo es de un negocio. El modelo de datos ya separa por `business_id`.
