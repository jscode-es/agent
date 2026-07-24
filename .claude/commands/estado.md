---
description: Muestra el estado actual de agent para un proyecto (o todos) sin ejecutar ningún trabajo nuevo — locks activos, tareas esperando aprobación y PRs/MRs abiertos recientes.
argument-hint: "[nombre-de-proyecto]"
allowed-tools: Read, Bash, Glob
---

Reporta el estado de `agent` para el proyecto `$ARGUMENTS` (o para todos los
proyectos en `projects/`, excluyendo `_example`, si no se indica ninguno).
Este comando es **solo lectura**: no adquiere locks, no toma tareas, no
escribe nada en el tracker ni en los repos.

Por cada proyecto:

1. Lee `projects/<id>/project.yaml`.
2. Consulta el tracker (`npx tsx scripts/cli/run.ts jira queryIssues ...`)
   con la `jql` del proyecto y clasifica cada issue que tenga la label
   `{aiLabelPrefix}ready` **o** esté asignado a la cuenta de
   `tracker.aiAssignee` (si el proyecto la configura):
   - **Bloqueada por otra ejecución**: tiene label
     `{lock.labelPrefix}<epoch>` vigente (`epoch + ttlMinutes*60 > now`).
   - **Esperando aprobación humana**: su estado ya es
     `tracker.transitions.onPlanPublished` pero no tiene la label
     `{approvalLabelPrefix}plan`, y su riesgo (label `risk:` o el default/
     override calculado) supera `approvals.requireApprovalAbove`.
   - **En curso**: tiene lock vigente y no está esperando aprobación.
   - **Pendiente**: elegible pero sin lock (se recogerá en el próximo
     `/iniciar`).
3. Resume cuántas tareas hay en cada categoría, con su `key` y `summary`.

## Salida

Una tabla o lista por proyecto con las categorías de arriba. Si una tarea
lleva bloqueada más de `ttlMinutes` sin que el lock se haya limpiado (señal
de una ejecución anterior que no terminó bien), márcala aparte como posible
lock huérfano.
