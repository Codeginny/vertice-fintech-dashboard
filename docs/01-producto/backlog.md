# Backlog por slices

Cada épica se cortó en slices verticales. El detalle con estimación y sprint está en [`docs/05-gestion/backlog-jira.csv`](../05-gestion/backlog-jira.csv), que se importa en Jira tal cual.

| Épica | Slices | Sprint |
|---|---|---|
| E1. Ingesta confiable | S1 cobro por API · S2 idempotencia · S4 webhook firmado · S9 carga manual y CSV | 1, 2 y 4 |
| E2. Rentabilidad del día | S3 punto de equilibrio dinámico · caja contra ganado | 1 |
| E3. Motor de reglas | S6 semáforo explicable · pantalla de reglas editables | 2 y 4 |
| E4. Transacciones y conciliación | S5 reembolso que revierte · S7 conciliación de payouts | 2 y 4 |
| E5. Planificación | S8 metas · simulador · proyección única | 3 |

## Cómo se cortó la conciliación
Primero salió como una sola historia: «conciliar los payouts». No pasaba el DoR (8 puntos, tres comportamientos distintos). Se cortó en tres slices que se pueden mostrar cada una por separado:

1. **Estados derivados:** cada cobro muestra si está pendiente, liquidado o atrasado.
2. **Payout contra movimientos:** cada liquidación con su diferencia.
3. **Excepciones accionables:** lista de lo que hay que reclamar, con el motivo.
