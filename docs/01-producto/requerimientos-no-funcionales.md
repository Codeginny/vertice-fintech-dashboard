# Requerimientos no funcionales (dinero)

Lo que se define con el líder técnico antes de construir cualquier historia que toque dinero.

| RNF | Requerimiento | Cómo se cumple | Cómo se prueba |
|---|---|---|---|
| **Idempotencia** | Un mismo aviso procesado N veces deja el mismo resultado que procesado una vez. | Clave única `(business_id, source, external_id)` en `events` y `insert … on conflict do nothing`. | Mandar el mismo aviso dos veces: la segunda respuesta es `duplicate`. |
| **Reintentos** | Si Vértice no responde, la pasarela reintenta sin riesgo. | Gracias a la idempotencia, reintentar es seguro. Un evento inválido responde 4xx para no reintentarlo en vano. | Cortar el servidor, reenviar desde Lemon Squeezy y ver un solo registro. |
| **Autenticidad** | Sólo la pasarela puede registrar cobros. | Firma HMAC-SHA256 del cuerpo crudo, comparada en tiempo constante (`timingSafeEqual`). La API genérica usa una API key guardada como hash SHA-256. | Firma alterada → 401. |
| **Reversión** | Un reembolso o contracargo nunca borra el cobro: lo revierte. | Evento negativo con `refers_to` al cobro original. El estado se deriva de los eventos. | El cobro reembolsado sigue visible, con estado «Reembolsada». |
| **Saldos** | Distinguir lo ganado de lo disponible. | `settles_at` por cobro: «Caja disponible» = liquidado; «Ganado, por liquidar» = pendiente. | Un cobro de hoy aparece en ganado y no en caja. |
| **Trazabilidad** | Cada número se puede explicar. | Cada alerta muestra su cálculo; cada payout, sus movimientos. | Revisión de las 7 reglas del semáforo. |
| **Precisión** | Sin errores de punto flotante en dinero. | `numeric(12,2)` en la base; redondeo a centavos en cada suma. | Payouts de prueba que concilian al centavo. |
| **Límite de carga** | Ninguna carga tira el servidor. | API: máximo 500 eventos por pedido. CSV: máximo 2 MB. | Lote de 501 → 413. |
