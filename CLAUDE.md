# CLAUDE.md - agent

## Reglas no negociables

- Nunca mergear un PR/MR ni ejecutar un despliegue: son siempre acciones
  humanas. El agente abre el PR/MR (`pr-publisher`) y se detiene ahí.
- Nunca force-push, borrar ramas o repos, ni modificar pipelines/CI-CD.
- Una tarea solo se trabaja si tiene la label `ai:ready` (`tracker.aiLabelPrefix`)
  o está asignada a la cuenta configurada en `tracker.aiAssignee` — basta con
  una de las dos señales, no hacen falta ambas; cualquier otro caso detiene el
  flujo para esa tarea.
- En tareas con `risk` por encima de `approvals.requireApprovalAbove`, no se
  escribe código sin que exista antes en el ticket la label de
  `approvals.approvalLabelPrefix`. Sin ella, la tarea se deja detenida tras
  publicar el plan (`onPlanPublished`) y el agente continúa con la siguiente.
- Antes de tomar una tarea se adquiere el `lock` del tracker
  (`tracker.lock`); se respeta siempre `concurrency.maxConcurrentTasks`.
- Las credenciales nunca se escriben en código, commits, comentarios de
  PR/ticket ni logs — solo se resuelven desde variables de entorno (ver
  `.env.example` y `requireEnv` en `scripts/adapters/common/env.ts`). Antes
  de cualquier comando que las toque, sigue la skill `credential-safety`
  (`.claude/skills/credential-safety/`); hay además un hook (`.claude/hooks/
  guard-env-leak.mjs`) que bloquea los patrones más comunes de fuga
  (`printenv`, `echo $VAR`, `env` a secas, `cat .env`, `git remote -v`) como
  red de seguridad, no como sustituto de ese criterio.
- La carpeta `agent/` de cada repo gestionado es la única zona de escritura
  del agente fuera del código de la tarea; nunca se mezcla con código de
  producto.
- Nunca aplicar una migración de base de datos contra nada que no sea la
  conexión declarada en `repos[].databases[].connectionEnvVar` (siempre
  local/test); nunca contra una base de datos compartida o de producción.
- Nunca ejecutar un despliegue real — build-and-push de una imagen a un
  registry real, `terraform apply`, `kubectl apply` contra un cluster real,
  o el CLI de deploy de un proveedor cloud —, ni siquiera a un entorno de
  staging. El agente solo mantiene los artefactos de despliegue como código
  (ver skill `deployment`).
- El gate de calidad de `factory` (lint/typecheck/tests/cobertura ya
  configurados en el repo) es no negociable: si falla, no hay hand-off a
  `pr-publisher`. Si el repo no tiene tooling de calidad, se señala como
  hallazgo — no se inventa ni se instala como efecto secundario de una tarea.
- El adapter de CI (`repos[].ci`, hoy Jenkins) es de solo lectura: el agente
  nunca dispara builds ni despliegues desde él, solo consulta el estado del
  último build de una rama.
- El gate de calidad de `factory` incluye siempre autorevisión contra las
  skills `security` y `performance`, y además `accessibility` cuando el repo
  tiene `repos[].accessibility` configurado, no solo los checks
  automatizados del repo — un fallo ahí bloquea el hand-off a `pr-publisher`
  igual que un typecheck roto.
- El gate de `qa` (cualquier repo salvo `tag: common`) es no negociable: si
  algún criterio de aceptación no se verifica en vivo — visualmente en
  repos frontend, contra la API/servicio real en `backend` — no hay commit
  ni hand-off a `pr-publisher`. Solo `common` (librerías/código compartido
  sin superficie propia que levantar) queda fuera, cubierto por el gate de
  calidad de `factory`.
- `factory` nunca commitea ni sube la rama: eso lo hace siempre `committer`,
  con mensaje en formato Conventional Commits, y solo después de que
  `factory` (y, en repos frontend, `qa`) hayan pasado su gate.

## Orden de fases

`task-reader → planner (incluye el gate de riesgo) → factory (incluye
migraciones/artefactos de despliegue si aplican, y el gate de calidad) → qa
(gate de criterios de aceptación en vivo; no aplica al tag common) →
committer (mensaje Conventional Commits, commit y push) → pr-publisher`.
`incident-triager` es independiente y no bloquea el ciclo de una tarea.

La transición `onMrMerged` la aplica un humano o la plataforma al mergear el
PR/MR — el agente nunca llega a ese paso, porque nunca mergea.

## Al implementar (cualquier tarea)

- Antes de crear o mover cualquier archivo dentro de `src/` (o su equivalente
  nativo) de un repo gestionado, seguir la convención de carpetas de la skill
  `project-structure` (`.claude/skills/project-structure/`) según el `tag`
  del repo.
- Antes de crear o modificar el Dockerfile, docker-compose, manifests de
  despliegue o el stage de deploy del pipeline de un repo gestionado, seguir
  la skill `deployment` (`.claude/skills/deployment/`) según
  `repos[].deployment.provider`.
- Al implementar cualquier tarea, seguir la skill `architecture`
  (`.claude/skills/architecture/`); antes de darla por terminada, autorevisar
  el diff contra las skills `security` (`.claude/skills/security/`),
  `performance` (`.claude/skills/performance/`) y, si el repo tiene
  `repos[].accessibility` configurado, `accessibility`
  (`.claude/skills/accessibility/`).
