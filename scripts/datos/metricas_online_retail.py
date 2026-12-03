"""
Calcula el árbol de métricas de Vértice sobre un dataset público real.

Fuente: Chen, D. (2019). Online Retail II. UCI Machine Learning Repository.
https://doi.org/10.24432/C5CG6D · Licencia CC BY 4.0.

Las facturas que empiezan con «C» son cancelaciones: se tratan como
reembolsos que apuntan al cobro original, igual que en Vértice.

Uso: python scripts/datos/metricas_online_retail.py ruta/online_retail_II.csv
Salida: docs/01-producto/metricas-dataset.json
"""
import json
import sys
from pathlib import Path

import pandas as pd

csv = Path(sys.argv[1])
d = pd.read_csv(csv, dtype={"Invoice": str, "StockCode": str}, parse_dates=["InvoiceDate"]).drop_duplicates()
d = d[(d.InvoiceDate >= "2010-12-01") & (d.InvoiceDate < "2011-12-01") & (d.Price > 0)]
d["importe"] = d.Quantity * d.Price
d["mes"] = d.InvoiceDate.dt.to_period("M").astype(str)
# Comisiones y ajustes no son ventas ni reembolsos de producto
d = d[~d.StockCode.str.match(r"^(POST|DOT|M|C2|BANK CHARGES|ADJUST|AMAZONFEE|TEST|D|S|B|PADS)$", na=False)]

es_cancel = d.Invoice.str.startswith("C")
cobros, cancel = d[~es_cancel & (d.Quantity > 0)], d[es_cancel]

por_mes = pd.DataFrame({
    "bruto": cobros.groupby("mes").importe.sum(),
    "reembolsos": -cancel.groupby("mes").importe.sum(),
    "facturas": cobros.groupby("mes").Invoice.nunique(),
    "clientes": cobros.groupby("mes")["Customer ID"].nunique(),
}).fillna(0)
por_mes["neto"] = por_mes.bruto - por_mes.reembolsos

fact = cobros.groupby("Invoice").importe.sum()
clientes = cobros.dropna(subset=["Customer ID"]).groupby("Customer ID").Invoice.nunique()

salida = {
    "fuente": "Online Retail II · UCI Machine Learning Repository · CC BY 4.0 · doi:10.24432/C5CG6D",
    "periodo": "2010-12 a 2011-11",
    "moneda": "GBP",
    "north_star_ingreso_neto_anual": round(por_mes.neto.sum()),
    "ingreso_bruto": round(por_mes.bruto.sum()),
    "tasa_reembolso_pct": round(100 * por_mes.reembolsos.sum() / por_mes.bruto.sum(), 2),
    "facturas": int(cobros.Invoice.nunique()),
    "ticket_promedio": round(fact.mean(), 2),
    "clientes_con_compra": int(clientes.size),
    "clientes_recurrentes_pct": round(100 * (clientes > 1).mean(), 1),
    "cancelaciones": int(cancel.Invoice.nunique()),
    "mensual": [{"mes": m, **{k: round(float(v)) for k, v in r.items()}} for m, r in por_mes.iterrows()],
}
destino = Path(__file__).resolve().parents[2] / "docs" / "01-producto" / "metricas-dataset.json"
destino.write_text(json.dumps(salida, ensure_ascii=False, indent=2))
print(json.dumps({k: v for k, v in salida.items() if k != "mensual"}, ensure_ascii=False, indent=2))
