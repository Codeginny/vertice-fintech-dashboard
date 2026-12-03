"""
Dashboard de cobros, reembolsos y clientes sobre Online Retail II (UCI, CC BY 4.0),
con las mismas reglas que metricas_online_retail.py: las facturas «C» son reembolsos.
Hecho con Pandas y matplotlib.

Uso: python scripts/datos/dashboard.py ruta/online_retail_II.csv
Salida: docs/dashboard/*.png
"""
import sys
from pathlib import Path

import numpy as np
import pandas as pd

from tablero_base import recortes, tablero

SALIDA = Path(__file__).resolve().parents[2] / "docs" / "dashboard" / "dashboard.png"
P = {"fondo": "#101014", "panel": "#18181F", "borde": "#2A2A35", "texto": "#F5F5F7", "suave": "#9A9AAB",
     "acento": "#6D5DFC", "suave_marca": "#DCD8FF", "atencion": "#FF9F43", "exito": "#2BD49A", "apagado": "#3A3A48",
     "titulo": "Sora", "cuerpo": "Inter", "fuente_etiqueta": "Sora-ExtraBold.ttf",
     "etiqueta": "#6D5DFC", "tinta_etiqueta": "#FFFFFF"}
MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"]


def pct(v):
    return f"{v:.1f} %".replace(".", ",")


def main():
    d = pd.read_csv(sys.argv[1], dtype={"Invoice": str, "StockCode": str}, parse_dates=["InvoiceDate"]).drop_duplicates()
    d = d[(d.InvoiceDate >= "2010-12-01") & (d.InvoiceDate < "2011-12-01") & (d.Price > 0)]
    d = d[~d.StockCode.str.match(r"^(POST|DOT|M|C2|BANK CHARGES|ADJUST|AMAZONFEE|TEST|D|S|B|PADS)$", na=False)]
    d["importe"] = d.Quantity * d.Price
    d["mes"] = d.InvoiceDate.dt.to_period("M")
    es_c = d.Invoice.str.startswith("C")
    cobros, reemb = d[~es_c & (d.Quantity > 0)], d[es_c]
    bruto = cobros.groupby("mes").importe.sum()
    devuelto = -reemb.groupby("mes").importe.sum().reindex(bruto.index, fill_value=0)
    neto = bruto - devuelto
    tasa = devuelto / bruto * 100
    tasa_total = devuelto.sum() / bruto.sum() * 100
    ticket = cobros.groupby("Invoice").importe.sum()
    compras = cobros.dropna(subset=["Customer ID"]).groupby("Customer ID").Invoice.nunique()
    grupos = pd.cut(compras, [0, 1, 4, 9, 999], labels=["1 compra", "2–4", "5–9", "10 o más"]).value_counts().sort_index()
    etiquetas = [f"{MESES[p.month - 1]} {p.year % 100:02d}" for p in bruto.index]

    def mensual(ax, p):
        x = np.arange(len(bruto))
        ax.bar(x, neto / 1e3, color=p["acento"], width=0.62, label="neto")
        ax.bar(x, devuelto / 1e3, bottom=neto / 1e3, color=p["atencion"], width=0.62, label="reembolsado")
        ax.set_xticks(x, etiquetas)
        ax.yaxis.set_major_formatter(lambda y, _: f"£{y:,.0f}k".replace(",", "."))
        ax.legend(frameon=False, labelcolor=p["texto"], loc="upper left")
        return [(11, neto.iloc[11] / 1e3 + 170, "Noviembre casi duplica a un mes promedio: la meta diaria no puede ser fija"),
                (1, bruto.iloc[1] / 1e3 + 120, "Enero devuelve unas cinco veces más que un mes típico")]

    def reembolsos(ax, p):
        x = np.arange(len(tasa))
        ax.plot(x, tasa, color=p["atencion"], lw=3, marker="o", ms=7)
        ax.axhline(tasa_total, color=p["suave"], ls="--", lw=1)
        ax.set_xticks(x[::3], etiquetas[::3]); ax.set_ylim(0, 16)
        ax.yaxis.set_major_formatter(lambda y, _: f"{y:.0f} %")
        return [(1, tasa.iloc[1] + 1.8, "El pico de enero: el semáforo tiene que vigilar la tasa después de la temporada alta")]

    def tickets(ax, p):
        b = np.arange(0, 1600, 50)
        ax.hist(ticket.clip(upper=1549), bins=b, color=p["acento"], alpha=0.9)
        med = ticket.median()
        ax.axvline(med, color=p["suave_marca"], lw=1.5, ls="--")
        ax.text(med + 330, ax.get_ylim()[1] * 0.9, f"- - mediana £{med:.0f}", color=p["suave_marca"], fontsize=10.5)
        ax.xaxis.set_major_formatter(lambda v, _: f"£{v:,.0f}".replace(",", "."))
        return [(1525, (ticket >= 1500).sum() + 260, "Pocas facturas grandes suben el promedio: el ticket medio engaña y conviene mirar la mediana")]

    def recurrencia(ax, p):
        ax.barh(range(len(grupos)), grupos.values, color=[p["apagado"], p["acento"], p["acento"], p["exito"]], height=0.6)
        tot = grupos.sum()
        for i, v in enumerate(grupos.values):
            ax.text(v + 25, i, f"{v:,} · {v / tot * 100:.0f} %".replace(",", "."), va="center", fontsize=10.5, color=p["texto"])
        ax.set_yticks(range(len(grupos)), grupos.index); ax.invert_yaxis()
        ax.set_xticks([]); ax.set_xlim(0, grupos.max() * 1.45); ax.grid(False)
        return [(grupos.iloc[0] * 1.3, 0, "Más de un tercio compra una sola vez: la recompra es el nodo con más margen para crecer")]

    meta = tablero(SALIDA, P, "Vértice · Cobros, reembolsos y clientes",
                   "Online Retail II · 12 meses (dic. 2010 – nov. 2011) · facturas canceladas tratadas como reembolsos · GBP",
                   [(f"£ {neto.sum() / 1e6:.1f} M".replace(".", ","), "North Star: ingreso neto del año", P["acento"]),
                    (pct(tasa_total), "de lo cobrado se reembolsa", P["atencion"]),
                    (f"£ {ticket.median():.0f}", f"ticket mediano (promedio £ {ticket.mean():.0f})", P["acento"]),
                    (f"{(compras > 1).mean() * 100:.0f} %", "de los clientes compró más de una vez", P["exito"])],
                   [("Ingreso neto y reembolsos por mes", "Barra completa: cobros brutos · violeta: lo que queda · naranja: lo reembolsado", mensual),
                    ("Tasa de reembolso", f"% de lo cobrado en el mes · línea: total {pct(tasa_total)}", reembolsos),
                    ("Distribución del ticket", "Cantidad de facturas por importe · la última barra junta todo lo que supera £1.500", tickets),
                    ("Recompra", "Clientes según cuántas veces compraron", recurrencia)],
                   "Fuente: Chen, D. (2019). Online Retail II. UCI Machine Learning Repository · CC BY 4.0 · Hecho con Python, Pandas y matplotlib")
    recortes(SALIDA, meta, ["recorte-mensual", "recorte-reembolsos", "recorte-ticket", "recorte-recompra"], P)
    print(SALIDA)


if __name__ == "__main__":
    main()
