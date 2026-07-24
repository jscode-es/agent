---
description: Crea una tarea nueva en el tracker de un proyecto siguiendo la estructura de templates/task.md, a partir de una descripción libre — sin preguntas interactivas de ajuste en cada uso.
argument-hint: <nombre-proyecto> <tag-repo> <descripción libre de la tarea>
allowed-tools: Read, Bash, Glob
---

Crea una tarea nueva en el tracker del proyecto `<nombre-proyecto>` (primer
argumento de `$ARGUMENTS`), etiquetada para el repo de `tag` `<tag-repo>`
(segundo argumento), a partir de la descripción libre que ocupa el resto de
`$ARGUMENTS`.

Este comando es de ejecución directa por una persona (como `/aprobar`) — no
lo invoques desde `/iniciar` ni desde ningún subagente.

## Pasos

1. Localiza `projects/<nombre-proyecto>/project.yaml`. Si no existe, o es
   `_example`, para y avisa — no hay nada que crear.
2. Confirma que `<tag-repo>` coincide con algún `repos[].tag` del proyecto.
   Si no coincide con ninguno, para y lista los tags válidos de ese
   proyecto — no adivines ni elijas uno por tu cuenta.
3. Mapea la descripción libre recibida sobre las secciones de
   `templates/task.md` (Contexto, Objetivo, Alcance incluido, Fuera de
   alcance, Criterios de aceptación, Diseño y referencias, Dependencias,
   Requisitos no funcionales, Estrategia de pruebas, Definición de
   terminado). **No preguntes al humano para completar lo que falte** — es
   la razón de ser de este comando, no interrumpir cada vez que se quiere
   dejar una tarea anotada. Para cualquier sección que la descripción no
   cubra, déjala en el ticket creado con un marcador explícito
   (`<!-- pendiente de completar -->`) en vez de inventar contenido o
   dejarla en blanco sin decir nada.
4. Crea el ticket:
   ```
   npx tsx scripts/cli/run.ts jira createIssue '{"config": <tracker.auth/mcp resuelto>, "args": [{"projectKey": "<tracker.projectKey>", "issueType": "<tracker.taskIssueType>", "summary": "<resumen corto derivado de la descripción>", "description": "<plantilla de templates/task.md ya rellenada>", "labels": ["<tracker.tagLabelPrefix><tag-repo>"]}]}'
   ```
5. **Nunca** añadas la label `{tracker.aiLabelPrefix}ready` en este paso, ni
   asignes el ticket a la cuenta de `tracker.aiAssignee` (si el proyecto la
   tiene configurada) — igual que exige `templates/task.md`, son dos señales
   alternativas de confirmación deliberada de que la plantilla está completa
   y decidida, no algo que se ponga al crear la tarea; sin ninguna de las
   dos, `task-reader` la ignora hasta que alguien la complete y la marque a
   mano. Si la descripción deja claro que el riesgo difiere de
   `approvals.defaultRisk`, añade también `{tracker.riskLabelPrefix}<nivel>`;
   si no es evidente, no la pongas — que quede el default del proyecto.

## Salida

Key y enlace del ticket creado, y la lista de secciones de la plantilla que
quedaron marcadas como pendientes de completar — para que quien la revise
sepa qué falta antes de poder marcarla `ai:ready`.
