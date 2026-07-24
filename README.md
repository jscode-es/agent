# agent

Un ticket entra en el tracker. Sale de ahí un PR abierto, con el código
implementado, revisado contra seguridad/rendimiento/accesibilidad, verificado
en vivo cuando hay UI de por medio, y con un historial de commits que se lee
como si lo hubiera escrito siempre el mismo desarrollador disciplinado — en
cualquier repo, cualquier tarea, cualquier ejecución. Lo único que no hace
`agent` es mergear ese PR o desplegarlo. Eso lo decide siempre una persona.

`agent` es un sistema multiagente (Claude Code) que automatiza el ciclo
completo de una tarea de desarrollo: desde que aparece elegible en el
tracker hasta que el PR/MR está abierto y esperando revisión humana. No es
un generador de código suelto ni un bot de PRs — es una tubería con fases
separadas, cada una con una responsabilidad y un criterio de parada claros,
y con los mismos guardarraíles operando en cada proyecto que gestione,
sea cual sea.

## Por qué existe

La parte mecánica de convertir un ticket bien escrito en un PR — leer el
ticket, plantear un plan, tocar los archivos correctos, seguir la
convención de carpetas y de arquitectura del repo, no romper seguridad ni
rendimiento, escribir un mensaje de commit decente, abrir el PR con contexto
— es trabajo real, pero no es donde un desarrollador aporta más valor. Ahí
es donde se repiten los mismos pasos, en el mismo orden, con la misma
disciplina, ticket tras ticket. `agent` se encarga de esa parte. Las
decisiones que de verdad importan — si una tarea de riesgo alto sigue
adelante, si el PR está bien y se mergea, si se despliega — nunca se las
apropia.

## Convivencia entre el agente y el equipo

El diseño parte de una regla simple: **el agente propone, la persona
dispone** en todo lo que no se puede deshacer.

- **Nada empieza sin que un humano lo pida.** Una tarea del tracker no se
  toca hasta que tiene la label `ai:ready` **o** está asignada a la cuenta de
  `tracker.aiAssignee` (si el proyecto la configura) — ninguna de las dos
  señales se pone al crear el ticket, se marcan deliberadamente cuando la
  plantilla (`templates/task.md`) está completa: contexto, criterios de
  aceptación, fuera de alcance, todo lo que el agente necesita para no tener
  que adivinar.
- **El riesgo alto para en seco hasta que alguien lo aprueba.** Si una
  tarea supera `approvals.requireApprovalAbove`, el agente publica el plan
  y se detiene ahí — no escribe una línea de código hasta que el ticket
  tiene la label de aprobación (o hasta `/aprobar`, el único comando de
  este repo pensado para que lo ejecute una persona a mano).
- **Lo que se verifica, se enseña.** La fase `qa` levanta la app o el
  servicio de verdad y adjunta evidencia al ticket — capturas de pantalla en
  frontend, transcripción de petición/respuesta contra la API real en
  backend — de que los criterios de aceptación se cumplen. No es "confía en
  mí", es "mira la evidencia".
- **El merge y el despliegue son siempre de una persona.** El agente abre
  el PR/MR y ahí termina su trabajo. Nunca mergea, nunca despliega, nunca
  hace force-push, nunca borra una rama.

## El pipeline

Cada fase es un subagente independiente (`.claude/agents/`), invocado desde
`/iniciar` (`.claude/commands/iniciar.md`), nunca por una persona
directamente. Si una fase falla o queda detenida, esa tarea concreta se
aparca y el resto del lote sigue sin bloquearse.

| Fase | Qué hace | Cuándo para |
| --- | --- | --- |
| `task-reader` | Consulta el tracker, filtra por `ai:ready` o asignación a `tracker.aiAssignee`, y por `tag`; calcula el riesgo y bloquea las tareas elegibles con un lock (labels con TTL). | Nunca — solo descarta lo que no es elegible. |
| `planner` | Lee la tarea completa, redacta el plan técnico y lo publica como comentario en el ticket. | Si el riesgo supera el umbral y no hay aprobación humana todavía. |
| `factory` | Clona el repo si es la primera vez, o lo sincroniza con el remoto si ya existe; implementa el plan siguiendo la skill `architecture` y la convención de carpetas del repo; corre el gate de calidad (lint/tests/cobertura del propio repo + autorevisión contra `security`, `performance` y, si aplica, `accessibility`). | Si el gate de calidad falla, o si el repo local tiene cambios sin commitear de una ejecución anterior. |
| `qa` | Levanta la app o el servicio y verifica en vivo cada criterio de aceptación: capturas de pantalla en repos frontend, transcripción de petición/respuesta en `backend`. No aplica a `common` (librerías sin superficie propia). Adjunta la evidencia al ticket. | Si algún criterio no se cumple contra la app/servicio real. |
| `committer` | Redacta el mensaje en formato Conventional Commits y deja la rama commiteada y subida. | No para — solo formatea y sube lo que ya pasó los gates anteriores. |
| `pr-publisher` | Abre el PR/MR, añade el estado de CI si lo hay, transiciona el ticket y libera el lock. | Nunca mergea ni despliega — su trabajo termina al abrir el PR/MR. |

`incident-triager` va por libre: sincroniza incidencias de Sentry (u otra
fuente configurada) como tickets nuevos, sin duplicar los que ya existen y
tipándolos explícitamente como bug — pero nunca los marca `ai:ready` ni los
asigna a `tracker.aiAssignee`. Que un incidente sincronizado se convierta en
una tarea que el agente trabaje sigue siendo decisión de una persona.

## Guardarraíles no negociables

Están descritos en detalle en [CLAUDE.md](CLAUDE.md); en resumen:

- Nunca mergea PR/MR, nunca despliega de verdad (ni siquiera a staging),
  nunca hace force-push ni borra ramas o repos.
- Nunca toca pipelines de CI/CD — el adapter de CI es de solo lectura,
  consulta estado, no dispara builds.
- Nunca aplica una migración de base de datos contra nada que no sea la
  conexión local/test declarada explícitamente para ello.
- Las credenciales nunca viven en código, commits ni comentarios — solo en
  variables de entorno, referenciadas por nombre desde `project.yaml`.
- Respeta siempre `concurrency.maxConcurrentTasks` y el `lock` del tracker,
  para que dos ejecuciones nunca se pisen la misma tarea.
- El gate de calidad de `factory` y el de `qa` son bloqueantes de verdad: si
  fallan, la tarea no avanza a la fase siguiente, no se "arregla" bajando el
  listón.

## Integraciones

Cada adapter (`scripts/adapters/`) habla la API directa del servicio si hay
credenciales configuradas, y solo cae a MCP como alternativa cuando no las
hay — sin fallback silencioso entre ambas, para que un fallo real de la
integración no se disfrace de éxito.

| Adapter | Para qué |
| --- | --- |
| `git` | Rama, commit, push sobre el repo local de cada tarea. |
| `github` / `gitlab` | Abrir el PR/MR, comentar, etiquetar. |
| `jira` | Leer y crear tickets, comentar, transicionar estado, adjuntar evidencia. |
| `jenkins` | Solo lectura: estado del último build de una rama. |
| `sentry` | Listar incidencias de producción por severidad/volumen. |
| `ollama` | LLM local, si el proyecto lo tiene disponible. |
| `assistant` | Proceso propio del core (no de un proyecto): Ollama si está accesible, si no un modelo pequeño de Claude, para tareas baratas del propio agente. Ver [Estado](#estado). |

## Skills

Checklists prácticos, no teoría — lo que cada fase autorrevisa o consulta
antes de dar algo por terminado (`.claude/skills/`):

- **architecture** — SOLID aplicado con criterio: abstracciones solo en
  costuras reales, nada de sobre-ingeniería especulativa.
- **security** — el checklist concreto de OWASP que importa en este
  contexto: inputs, authZ/authN, secretos, subida de archivos, CORS.
- **performance** — patrones ya conocidos como costosos (N+1, listados sin
  paginar, índices que faltan) sin licencia para optimizar prematuramente.
- **accessibility** — checklist WCAG escalado al nivel (`A`/`AA`/`AAA`) que
  cada repo frontend declara en su configuración.
- **project-structure** — convención de carpetas por tipo de proyecto (web,
  apps nativas, TV, backend, CMS...), para que el código nuevo caiga siempre
  en el mismo sitio, sea cual sea la tarea o la ejecución que lo escriba.
- **deployment** — convención de artefactos de despliegue (Dockerfile,
  manifests) por proveedor, siempre como código — nunca ejecutados de verdad.

## Comandos

- `/iniciar <proyecto|todos>` — ejecuta el flujo completo (incidencias,
  tareas elegibles, plan, código, QA, commit, PR), siempre parando antes de
  mergear.
- `/estado [proyecto]` — solo lectura: locks activos, tareas esperando
  aprobación, PRs/MRs abiertos recientes.
- `/aprobar <jira-key> [proyecto]` — el único comando pensado para que lo
  ejecute una persona directamente: aplica la label de aprobación a una
  tarea de riesgo alto/crítico.
- `/sincronizar-incidencias [proyecto|todos]` — lanza `incident-triager` a
  mano, sin esperar al ciclo completo de `/iniciar`.
- `/crear-tarea <proyecto> <tag-repo> <descripción libre>` — crea un ticket
  siguiendo `templates/task.md` a partir de una descripción libre, sin
  preguntas de ajuste en cada uso. Nunca la marca `ai:ready` ni la asigna a
  `tracker.aiAssignee` — eso lo decide siempre una persona, al terminar de
  completar la plantilla.

## Configurar un proyecto

Cada proyecto real que gestiona `agent` vive en `projects/<nombre>/project.yaml`
y es 100% autocontenido: su propio tracker, sus propios repositorios, su
propia fuente de diseño e incidencias si aplica, su propia ventana horaria si
se ejecuta de forma continua. No hay configuración compartida entre proyectos
ni credenciales en texto plano — se referencian por el nombre de una
variable de entorno (ver `.env.example`). `projects/_example/project.yaml`
es la plantilla comentada de referencia; el agente la ignora siempre al
listar proyectos reales.

Documentación completa de todos los atributos en [docs/config.md](docs/config.md).

## Carpeta `agent/` en cada repositorio

Al operar por primera vez sobre un repo (`repos[].local_path`), el agente crea
en su raíz una carpeta `agent/` — su zona de trabajo privada dentro del propio
repositorio del proyecto. Es la única zona en la que el agente escribe fuera
del código de la tarea, y nunca debe mezclarse con el código de producto:

- **scripts/** — scripts auxiliares que el agente genera o usa para
  ejecutar la tarea (linters, generadores, checks puntuales, etc.).
- **history/** — registro de lo ejecutado por tarea: plan, comandos
  corridos, decisiones tomadas y resultado, para poder auditar o retomar
  el trabajo.
- Cualquier otro artefacto temporal o de apoyo que el agente necesite
  durante la ejecución de una tarea sobre ese repo.

Es una zona segura: no forma parte del código de producto ni se incluye en
los commits de la tarea. Cada repo declara si quiere versionar esta carpeta
(commiteando `agent/` para conservar histórico entre ejecuciones) o
ignorarla (añadiéndola a su `.gitignore`); `agent` no asume una u otra por
defecto.

## Estructura del repo

```
projects/<nombre>/project.yaml   Configuración autocontenida de cada proyecto
projects/_example/                Plantilla comentada (ignorada al listar proyectos)
scripts/adapters/                 Integraciones: git, github, gitlab, jira, jenkins, sentry, ollama, assistant
scripts/cli/                      Dispatcher fino sobre los adapters
.claude/agents/                   Las fases del pipeline (task-reader, planner, factory, qa, committer, pr-publisher, incident-triager)
.claude/commands/                 Comandos como /iniciar
.claude/skills/                   Checklists que las fases autorrevisan o consultan
docs/                             Documentación adicional del proyecto
templates/task.md                 Plantilla que un ticket debe cumplir antes de llevar ai:ready
```

## Requisitos y arranque

Node 20+. `npm install` para las dependencias de los adapters. Cada adapter
se puede invocar suelto para probarlo sin pasar por ningún subagente:

```
npx tsx scripts/cli/run.ts <adapter> <operación> '{"config": {...}, "args": [...]}'
npm run typecheck
```

## Estado

La estructura de proyectos, el formato de `project.yaml` y todos los
adapters están implementados. El CLI (`scripts/cli/`) es hoy un dispatcher
fino sobre ellos — la orquestación real del pipeline vive en los subagentes
de Claude Code (`.claude/agents/` + `/iniciar`), no en un orquestador
headless todavía.

Dos piezas están conscientemente a medias, y se documentan así en vez de
fingir que ya están resueltas:

- **`assistant`**: el adapter (Ollama con fallback a un modelo pequeño de
  Claude) existe y sus variables de entorno están documentadas en
  `.env.example`, pero ninguna fase del pipeline lo invoca todavía — falta
  decidir en qué pasos concretos (redactar un comentario, clasificar una
  incidencia) tiene sentido delegar en un modelo barato en vez de en el
  propio subagente.
- **Operación continua**: cada proyecto puede declarar `schedule` (días,
  horas, timezone) para que una ejecución recurrente de `/iniciar` sepa
  cuándo tocarlo, pero no hay todavía ninguna ejecución recurrente
  configurada — falta el primer proyecto real y decidir si esa recurrencia
  vive en una rutina en la nube o en una tarea programada local (ver
  [docs/config.md](docs/config.md#schedule) para el trade-off).

No es una lista de excusas: es la misma disciplina que el propio agente
aplica a cada tarea — señalar lo que falta como hallazgo, no inventarlo ni
instalarlo como efecto secundario de otra cosa.
