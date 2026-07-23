---
description: Aprueba el plan de una tarea de riesgo alto/crítico desde Claude Code, aplicando la label de approvals.approvalLabelPrefix en el ticket — atajo al mismo gate que se aprueba directamente en Jira.
argument-hint: <jira-key> [nombre-de-proyecto]
allowed-tools: Read, Bash, Glob
---

Aprueba el plan de la tarea `$ARGUMENTS` (primer argumento: key del ticket;
segundo, opcional: id del proyecto — si se omite, búscala en todos los
`projects/*/project.yaml` excepto `_example`).

Este comando es el único punto de este repo pensado para ejecución directa
por un humano dentro del ciclo de una tarea (no lo invoques desde
`/iniciar` ni desde ningún subagente).

## Pasos

1. Localiza el proyecto al que pertenece la tarea (por el `projectKey` del
   `tracker` o por el argumento explícito).
2. Confirma que el ticket existe y que su riesgo (label `risk:` o el
   default/override del proyecto) efectivamente supera
   `approvals.requireApprovalAbove` — si no lo supera, avisa de que esta
   tarea no necesita aprobación explícita, el flujo normal ya la cubre.
3. Confirma que el ticket tiene un plan publicado (estado
   `tracker.transitions.onPlanPublished` o un comentario de `planner`). Si
   no lo tiene, avisa: aprobar antes de que exista un plan no tiene efecto
   útil.
4. Aplica la label `{approvals.approvalLabelPrefix}plan` (p. ej.
   `approved:plan`) al ticket vía `jira setLabels`, conservando las labels
   existentes.
5. Confirma al humano que la tarea quedará recogida en la próxima ejecución
   de `/iniciar <proyecto>` (o `/iniciar todos`) — este comando no dispara
   `factory` ni `pr-publisher` por sí mismo.
