# Árbol de métricas

```
North Star: ingreso neto conciliado del mes
│   = cobros brutos − reembolsos − comisiones, sólo lo que ya llegó en un payout
├── Cobros brutos = facturas × ticket promedio
│   ├── Facturas por mes          ← adquisición y recompra
│   └── Ticket promedio
├── Reembolsos / cobros brutos   (tasa de reembolso, cuanto más baja mejor)
├── Comisiones / cobros brutos   (5 % + USD 0,50 en la demo)
└── Payouts conciliados sin intervención (%)
KPIs de uso del producto
├── Días por semana que se abre «Hoy»
├── Tiempo de cierre de una quincena
└── Excepciones resueltas en menos de 48 h
Guardarraíles
├── Cobros duplicados = 0
├── Reembolsos sin cobro original visibles en Conciliación
└── Change Failure Rate de los deploys < 15 %
```

## Con datos reales
Para que el árbol no quede en teoría, lo calculé sobre **Online Retail II** (Chen, 2019, UCI Machine Learning Repository, [doi:10.24432/C5CG6D](https://doi.org/10.24432/C5CG6D), licencia **CC BY 4.0**): ventas reales de un mayorista online británico. Las facturas que empiezan con «C» son cancelaciones y se tratan como reembolsos que apuntan al cobro original. Se excluyen comisiones y ajustes (Amazon fee, cargos bancarios, envíos).

Script: `scripts/datos/metricas_online_retail.py` · salida: [`metricas-dataset.json`](metricas-dataset.json). Período: diciembre de 2010 a noviembre de 2011, en GBP.

| Nodo | Valor |
|---|---|
| North Star: ingreso neto anual | GBP 9.324.766 |
| Cobros brutos | GBP 9.633.408 |
| Facturas | 18.957 |
| Ticket promedio | GBP 508,17 |
| Tasa de reembolso | 3,2 % |
| Clientes que compraron más de una vez | 63,9 % de 4.293 |

El dataset no trae comisiones ni payouts: esos nodos se siguen midiendo con los datos simulados de la demo.
