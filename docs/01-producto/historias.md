# Historias con criterios de aceptación

Cada historia cumple la [Definition of Ready](definition-of-ready.md). Las pruebas manuales de cada criterio están en `docs/05-gestion/README.md`.

## H-02. El mismo cobro no suma dos veces
**Como** fundadora **quiero** que un cobro que la pasarela avisa dos veces cuente una sola **para** que los números no se inflen.

```gherkin
Escenario: la pasarela reintenta el aviso
  Dado un cobro "invoice-1" de USD 20 ya registrado
  Cuando llega otra vez el aviso de "invoice-1"
  Entonces la respuesta es "duplicate"
  Y los ingresos del día siguen sumando USD 20

Escenario: dos pasarelas usan el mismo ID
  Dado un cobro "1001" de Lemon Squeezy
  Cuando llega un cobro "1001" de Stripe
  Entonces se registran los dos, porque la clave es (pasarela, ID)
```

## H-04. Webhook firmado de la pasarela
```gherkin
Escenario: aviso con firma válida
  Dado el secreto compartido con la pasarela
  Cuando llega "subscription_payment_success" firmado con HMAC-SHA256
  Entonces se registra el cobro con su comisión y su fecha estimada de liquidación

Escenario: aviso con firma inválida
  Cuando llega un aviso con una firma que no coincide
  Entonces se rechaza con 401 y no se registra nada
```

## H-05. Reembolso que revierte el cobro
```gherkin
Escenario: reembolso de un cobro existente
  Dado el cobro "invoice-7" en estado "Liquidada"
  Cuando llega el reembolso de "invoice-7"
  Entonces se registra un movimiento negativo que apunta a "invoice-7"
  Y el cobro pasa a "Reembolsada"
  Y el reembolso resta el día en que ocurrió, no el día del cobro

Escenario: reembolso de un cobro desconocido
  Cuando llega un reembolso de "invoice-881", que no existe
  Entonces se registra igual
  Y aparece en Conciliación como "Reversión sin cobro original"
```

## H-07. Conciliación de payouts
```gherkin
Escenario: el payout coincide
  Dado un payout de USD 331,70 con 24 movimientos
  Cuando sus cobros netos menos sus reembolsos suman USD 331,70
  Entonces la diferencia es "OK"

Escenario: el payout pagó de menos
  Dado un payout de USD 634,75
  Cuando sus movimientos suman USD 637,95
  Entonces aparece la excepción "Payout con diferencia" por USD -3,20

Escenario: un cobro vencido no se liquidó
  Dado un cobro con fecha de liquidación vencida
  Y que no está en ningún payout
  Entonces su estado es "Atrasada"
  Y aparece la excepción "Cobro sin liquidar" con los días de atraso
```

## H-06. Kill-switch de publicidad
```gherkin
Escenario: campaña con datos suficientes y ROAS bajo
  Dado que una campaña gastó USD 45 en 72 h y devolvió USD 12
  Y que el gasto mínimo para juzgarla es USD 30
  Cuando el ROAS (0,27) es menor que el de equilibrio (1,10)
  Entonces el semáforo muestra "Pausá o revisá la campaña" con esos números

Escenario: campaña sin datos suficientes
  Dado que una campaña gastó USD 10 y tuvo 1 conversión
  Entonces no se juzga, aunque el ROAS sea bajo
```
