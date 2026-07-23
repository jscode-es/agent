---
description: Ejecuta el flujo completo de agent para un proyecto (o todos) — incidencias, tareas elegibles, plan, código y PR/MR, siempre parando antes de mergear.
argument-hint: <nombre-de-proyecto|todos>
allowed-tools: Task, Read, Glob
---

Ejecuta el flujo de `agent` para el proyecto `$ARGUMENTS`.

## Resolver el/los proyectos

- Si `$ARGUMENTS` es `todos`: lista las carpetas de `projects/` (con `Glob`,
  patrón `projects/*/project.yaml`) excluyendo `projects/_example/`. Procesa
  cada proyecto encontrado, uno detrás de otro.
- Si no: usa `projects/$ARGUMENTS/project.yaml`. Si no existe, o es
  `_example`, para y avisa — no hay nada que iniciar.

## Por cada proyecto

0. Si el proyecto tiene `schedule` configurado, compruébalo antes de hacer
   nada más: calcula la hora actual en `schedule.timezone` y comprueba que
   el día cae dentro de `schedule.days` (`weekdays` = lunes a viernes, `all`
   = cualquier día) y la hora dentro de `schedule.hours`. Si está fuera de
   ventana, sáltate el proyecto entero (no invoques ni `incident-triager` ni
   `task-reader`) y anótalo en el resumen final como "fuera de horario
   programado". Un proyecto sin `schedule` siempre se procesa, sea cual sea
   la hora — este chequeo solo existe para ejecuciones recurrentes
   (`schedule`/cron), no para invocaciones manuales de `/iniciar <nombre>`.
1. Invoca al subagente `incident-triager` (vía `Task`) con el `id` del
   proyecto, para sincronizar incidencias antes de mirar tareas nuevas.
2. Invoca al subagente `task-reader` con el `id` del proyecto. Te devuelve
   las tareas elegibles y ya bloqueadas (hasta `concurrency.maxConcurrentTasks`).
3. Para cada tarea que `task-reader` dejó bloqueada:
   a. Invoca `planner` con esa tarea. Si el resultado indica que quedó
      **esperando aprobación humana** (gate de riesgo, ver `CLAUDE.md`), no
      sigas con esta tarea — pasa a la siguiente. El lock queda puesto; se
      recogerá en una ejecución futura de `/iniciar` una vez aprobada (ver
      `/aprobar`).
   b. Si `planner` continuó normalmente, invoca `factory` con el plan
      resultante.
   c. Si `factory` terminó sin errores y el `tag` del repo afectado es
      frontend (`web`, `app-rn`, `app-ios`, `app-android`, `tv-web`,
      `tv-native`, `cms`, `desktop`), invoca `qa`. Si `qa` bloquea la tarea
      (algún criterio de aceptación no se cumplió en vivo), no sigas — pasa
      a la siguiente tarea. Si el repo no es frontend, sáltate `qa` y
      continúa directo al siguiente paso.
   d. Invoca `committer` para redactar el mensaje Conventional Commits y
      dejar la rama commiteada y subida.
   e. Invoca `pr-publisher` para abrir el PR/MR y liberar el lock.
   f. Si cualquier fase falla, deja constancia del error en tu resumen final
      y sigue con la siguiente tarea — un fallo en una tarea no debe frenar
      al resto.

## Al terminar

Resume por proyecto: tareas procesadas con éxito (con enlace al PR/MR
abierto), tareas detenidas esperando aprobación humana, tareas descartadas
por `task-reader` (y por qué), y errores encontrados. No mergees, no
despliegues, no lo sugieras como parte de este comando — eso es siempre
decisión y acción humana fuera de `agent`.
