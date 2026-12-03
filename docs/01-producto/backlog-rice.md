# Backlog v2 priorizado con RICE

**RICE = Alcance × Impacto × Confianza ÷ Esfuerzo.** Alcance: usuarios por trimestre (estimado, simulado). Impacto: 3 enorme · 2 alto · 1 medio · 0,5 bajo. Confianza: qué tan respaldada está la estimación. Esfuerzo: semanas de una persona.

| # | Ítem | Alcance | Impacto | Confianza | Esfuerzo | RICE |
|---|---|---|---|---|---|---|
| 1 | Conciliación en tarjetas en el celular | 900 | 1 | 100 % | 1 | **900** |
| 2 | Exportar la conciliación para contabilidad | 300 | 2 | 80 % | 1 | **480** |
| 3 | Cierre diario por cron con resumen por mail | 900 | 1 | 80 % | 2 | **360** |
| 4 | Gráfico mes a mes en el simulador | 600 | 0,5 | 80 % | 1 | **240** |
| 5 | Adaptador de Stripe | 400 | 2 | 80 % | 3 | **213** |
| 6 | Multi-moneda ARS/USD | 500 | 2 | 50 % | 5 | **100** |
| 7 | Contracargos con plazo de disputa | 150 | 3 | 50 % | 3 | **75** |

## Lectura
- Lo primero no es la integración más vistosa sino la más usada: la fundadora mira Conciliación desde el celular y hoy la tabla se desliza de costado.
- Stripe tiene alto impacto, pero su esfuerzo lo baja al quinto puesto. Se mueve arriba si un cliente pago lo pide (sube la confianza).
- Contracargos queda último por alcance chico, aunque es el de mayor impacto por caso: se revisa cada trimestre.
