# Definition of Ready

Una historia pasa a desarrollo sólo si cumple **todo** lo siguiente. Es el filtro antes de entregarle trabajo a un equipo o a un proveedor externo: lo que no está claro se discute acá, no en la revisión.

1. **Es una slice vertical:** entrega valor que se puede mostrar de punta a punta, no «el endpoint» o «la pantalla» por separado.
2. **Tiene un dueño de negocio** que la acepta o la rechaza.
3. **Criterios de aceptación en Gherkin**, con al menos un caso feliz y un caso de error.
4. **Estados de la transacción afectados**, si toca dinero: qué estado tiene antes, cuál después y qué pasa si el proceso se corta a la mitad.
5. **Requerimientos no funcionales explícitos**, si toca dinero: idempotencia, reintentos, reversión y efecto en el saldo (ver [RNF](requerimientos-no-funcionales.md)).
6. **Datos de prueba definidos:** qué evento o archivo se usa para probarla.
7. **Dependencias resueltas:** si necesita algo de la pasarela (un secreto, un tipo de evento), ya está disponible.
8. **Estimada por el equipo** y entra en un sprint. Si pasa de 5 puntos, se corta de nuevo.
9. **Métrica de éxito:** cómo se sabe que funcionó en producción.
10. **Una sola fuente por dato:** si dos pantallas muestran el mismo número, la historia dice de dónde sale (agregado después del sprint 3).

## Ejemplo: una historia que no pasó el DoR
> «Como fundadora quiero ver los reembolsos.»

Le faltaban los puntos 3, 4 y 5: no decía si el reembolso resta del día del cobro o del día del reembolso, ni qué pasa si la pasarela manda dos veces el mismo aviso. Se reescribió como [H-05](historias.md#h-05-reembolso-que-revierte-el-cobro).
