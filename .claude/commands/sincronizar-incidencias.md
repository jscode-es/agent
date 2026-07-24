---
description: Lanza manualmente la sincronización de incidencias (Sentry → tareas del tracker) para un proyecto o todos, sin esperar a que ocurra como parte de /iniciar.
argument-hint: "[nombre-de-proyecto|todos]"
allowed-tools: Task, Read, Glob
---

Sincroniza incidencias para el proyecto `$ARGUMENTS` (o todos los proyectos
en `projects/`, excluyendo `_example`, si se indica `todos` o se omite el
argumento).

Por cada proyecto, invoca al subagente `incident-triager` con su `id`. No
ejecutes ninguna otra fase del flujo (`task-reader`/`planner`/`factory`/
`pr-publisher`) — este comando solo alimenta el tracker con tareas nuevas a
partir de incidencias reales; que esas tareas se trabajen depende de que un
humano las complete con `templates/task.md` y las marque `ai:ready` (o las
asigne a la cuenta de `tracker.aiAssignee`, si el proyecto la configura).

Al terminar, resume por proyecto los tickets nuevos creados y los incidentes
descartados por ya tener ticket abierto.
