---
name: performance
description: Use before finishing any implementation in factory that touches data listings, database queries, rendering of collections, or network calls. Flags known-expensive patterns without pushing premature optimization. Triggers: "listado", "paginación", "query", "N+1", "render de lista", "llamada a API", "bundle size", "índice de base de datos".
---

# Checklist de rendimiento

El objetivo no es optimizar todo lo posible — es no introducir patrones ya
conocidos como costosos en el código que la tarea toca. No es licencia para
refactorizar código no relacionado con la tarea.

## Checklist

- **Base de datos**: si el patrón de query nuevo filtra/ordena/hace join por
  una columna, comprueba que está indexada (o déjalo anotado en el PR si no
  puedes crear el índice tú mismo). Evita N+1: un bucle que lanza una query
  por elemento — usa batch o join en su lugar.
- **Listados/colecciones**: pagina o virtualiza cualquier colección que
  pueda crecer sin límite. No traigas del backend más de lo que la UI va a
  renderizar.
- **Renderizado (web/app)**: evita tormentas de re-render (keys estables,
  memoiza valores derivados costosos) solo donde el componente ya re-renderiza
  con frecuencia — no envuelvas todo en memo especulativamente.
- **Red**: agrupa llamadas cuando la API lo soporte; no llames al mismo
  endpoint en un bucle si existe una versión bulk.
- **Migraciones** (si la tarea toca `repos[].databases[]`): una columna
  nueva que se va a filtrar/ordenar con frecuencia lleva su índice en la
  misma migración, no como una tarea aparte "para más adelante".

## Cuándo dudar

Si no está claro si algo es "prematuro": ¿lo justifican los criterios de
aceptación de la tarea o un volumen de datos ya conocido? Si no, dejar una
nota breve en el plan/PR en vez de adivinar y optimizar sin evidencia.

## Cuándo aplicarla

Como autorevisión dentro del gate de calidad de `factory`, antes de
entregar a `pr-publisher` — igual que `security`, es parte de la revisión
final del diff, no una fase aparte.
