# Sistema de diseño de Vértice

Los tokens viven en `app/globals.css` (bloque `@theme` de Tailwind 4) y son la única fuente de color y tipografía: ningún componente usa un hexadecimal suelto.

## Tokens
| Token | Valor | Uso |
|---|---|---|
| `grafito-950` | #101014 | Fondo de la app, campos de texto |
| `grafito-900` | #18181f | Tarjetas |
| `grafito-800` | #22222b | Pistas de barras de progreso |
| `grafito-700` | #2a2a35 | Bordes y divisores |
| `grafito-400` | #9a9aab | Texto secundario |
| `grafito-200` | #d9d9e3 | Texto principal |
| `marca` | #6d5dfc | Acción principal, foco, avance |
| `marca-profundo` | #4b3bd6 | Hover y presionado de la acción principal |
| `marca-suave` | #dcd8ff | Texto sobre fondos de marca |
| `exito` | #2bd49a | Semáforo verde, «Liquidada», conciliación OK (funcional) |
| `alerta` | #ff9f43 | Semáforo naranja, «Atrasada», diferencias (funcional) |
| `peligro` | #ff5d6c | Sólo semáforo crítico y contracargo (funcional, nunca acento) |

Tipografía: Sora para títulos (`font-display`, tracking −0,02 em), Inter para texto, JetBrains Mono para todo monto, así las cifras se alinean.
Radios: 8 px campos · 12 px tarjetas · 24 px paneles destacados · píldora para botones y estados.
Espaciado: escala de 4 px (p-4, p-5, p-6).

## Componentes y estados
| Componente | Variantes | Estados |
|---|---|---|
| Botón | Primario (`bg-marca`, píldora) · Secundario (borde grafito) | Reposo · hover (`marca-profundo` / borde marca) · foco visible · deshabilitado (40 % opacidad) |
| Tarjeta | Normal · Alerta (`border-alerta/40`, fondo `alerta/5`) | — |
| Campo | Texto · número (monoespaciado) · archivo | Reposo · foco (borde `marca`) · error (mensaje debajo, por campo) |
| Estado de transacción | Pendiente · Liquidada · Atrasada · Reembolsada · Contracargo | Siempre color + nombre escrito + descripción en el tooltip |
| Alerta del semáforo | Verde · naranja · rojo | Título con verbo + «por qué» con los números que la dispararon |
| Barra de progreso | Meta del día · avance del mes | Vacía · en curso · cumplida (verde) |
| Tabla | Conciliación · movimientos | Con datos · vacía (texto que explica cómo cargar) · con excepción resaltada |

## Reglas
1. El color nunca va solo: cada estado lleva su nombre escrito.
2. Verde, naranja y rojo son funcionales; el acento de marca es siempre índigo.
3. Los montos van siempre en monoespaciada y alineados a la derecha.
