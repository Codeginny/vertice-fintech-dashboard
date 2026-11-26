# 5. Gestión

> Los sprints, las estimaciones y las métricas de entrega son **simulados** a partir del trabajo real del proyecto: las historias y los bugs existieron, las fechas y los equipos no.

## Forma de trabajo
- **4 sprints de una semana.** Planning el lunes, revisión con demo el viernes.
- **Backlog en Jira** con épicas, slices y story points: [`backlog-jira.csv`](backlog-jira.csv) (se importa tal cual).
- **Documentación en Confluence:** las páginas de `docs/01-producto/` (DoR, historias, RNF) son las que se publicarían ahí.
- **Definition of Done:** criterios de aceptación probados, sin errores de tipos (`npm run typecheck`), probado en la demo y documentado.

## Sprints
| Sprint | Objetivo | Comprometido | Entregado | Varianza |
|---|---|---|---|---|
| 1 | Un cobro entra y define la meta del día | 12 pts | 12 pts | 0 % |
| 2 | Cobros reales, reembolsos y semáforo | 13 pts | 13 pts | 0 % |
| 3 | Metas y simulador | 8 pts | 11 pts | +38 % |
| 4 | Conciliación y carga manual | 15 pts | 16 pts | +7 % |

La varianza del sprint 3 vino de un **bug por definición**: Metas y el simulador calculaban la fecha de la meta con dos métodos distintos (7 y 6 meses). La historia no decía cuál era «el ritmo actual». Se resolvió con una proyección única y se agregó al DoR: «si dos pantallas muestran el mismo dato, la historia define una sola fuente».

## Métricas de entrega
| Métrica | Valor | Cómo se mide |
|---|---|---|
| **Change Failure Rate** | 2 de 15 entregas (13 %) | Entregas que necesitaron una corrección posterior. |
| **Bugs por definición** | 2 | Bugs que no eran de código sino de una historia ambigua. |
| **Varianza de estimación** | +11 % promedio | Puntos entregados contra comprometidos. |
| **Lead time de una slice** | 1,5 días promedio | Desde «Listo para desarrollo» hasta «Hecho». |

## Auditoría de historias
Antes de pasar a desarrollo, cada historia se revisó contra el DoR. Las dos que volvieron:
- «Ver los reembolsos»: le faltaban estados y RNF. Se reescribió como H-05.
- «Conciliar los payouts»: 8 puntos y tres comportamientos. Se cortó en S7a, S7b y S7c.
