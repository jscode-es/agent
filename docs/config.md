# Config project

Cada proyecto gestionado por `agent` se define en un único archivo
`projects/<nombre>/project.yaml`, 100% autocontenido: su propio tracker, sus
propios repositorios, su propia fuente de diseño y de incidencias si aplica.
No hay configuración compartida entre proyectos. Las credenciales nunca van en
texto plano aquí — se referencian por el nombre de una variable de entorno
(ver `.env.example`).

Como referencia se usa `projects/_example/project.yaml`.

## Raíz

| Atributo | Tipo   | Obligatorio | Descripción                                                |
| -------- | ------ | ----------- | ------------------------------------------------------------ |
| `id`     | string | Sí          | Identificador único del proyecto (slug).                     |
| `name`   | string | Sí          | Nombre legible del proyecto.                                  |
| `methodology` | object | Sí    | Metodología ágil del proyecto. Ver [methodology](#methodology). |
| `tracker` | object | Sí         | Configuración del sistema de gestión de tareas. Ver [tracker](#tracker). |
| `repos`  | array  | Sí          | Lista de repositorios del proyecto. Ver [repos](#repos).      |
| `approvals` | object | Sí       | Política de riesgo y aprobación. Ver [approvals](#approvals). |
| `branchNaming` | object | Sí    | Convención de nombres de rama. Ver [branchNaming](#branchnaming). |
| `concurrency` | object | Sí     | Límites de ejecución concurrente. Ver [concurrency](#concurrency). |
| `schedule` | object | No        | Ventana horaria en la que este proyecto puede procesarse en una ejecución continua de `/iniciar`. Ver [schedule](#schedule). |

## `methodology`

Metodología ágil que sigue el proyecto. Informa al agente de cómo
interpretar el flujo de tareas del tracker (p. ej. trabajo por sprints vs.
flujo continuo con límite de trabajo en curso).

| Atributo | Tipo   | Obligatorio | Descripción                                                              |
| -------- | ------ | ----------- | --------------------------------------------------------------------------- |
| `type`   | string | Sí          | Metodología ágil. Valores soportados: `scrum`, `kanban`, `scrumban`.        |
| `sprintDurationWeeks` | number | No* | Duración del sprint en semanas. Solo aplica si `type` es `scrum` o `scrumban`. |

\* Obligatorio cuando `type` es `scrum`; ignorado si `type` es `kanban`.

## `tracker`

Sistema de gestión de tareas (issues) del proyecto.

| Atributo         | Tipo   | Obligatorio | Descripción                                                                 |
| ---------------- | ------ | ----------- | ---------------------------------------------------------------------------- |
| `type`           | string | Sí          | Tipo de tracker. Adapter soportado: `jira`.                                   |
| `baseUrl`        | string | Sí          | URL base de la instancia del tracker.                                        |
| `projectKey`     | string | Sí          | Clave del proyecto en el tracker (p. ej. `EX` en Jira).                       |
| `auth`           | object | No          | Credenciales de acceso a la API directa. Ver [tracker.auth](#trackerauth).    |
| `mcp`            | object | No          | Conexión MCP, usada solo si no hay `auth`. Ver [mcp](#mcp).                   |
| `query`          | object | Sí          | Qué tareas recoger. Ver [tracker.query](#trackerquery).                      |
| `tagLabelPrefix` | string | Sí          | Prefijo de label usado para enrutar una tarea a un repo por su `tag`.        |
| `riskLabelPrefix`| string | Sí          | Prefijo de label usado para marcar el riesgo asignado a una tarea.           |
| `aiLabelPrefix`  | string | Sí          | Prefijo de label usado para marcar que una tarea la gestiona el agente/IA. Es una de las dos señales de "lista para el agente"; la otra es `aiAssignee`. |
| `aiAssignee`     | object | No          | Señal alternativa a la label `aiLabelPrefix`: el ticket asignado a esta persona/cuenta también se considera listo. Ver [tracker.aiAssignee](#trackeraiassignee). |
| `bugIssueType`   | string | Sí          | Tipo de issue (`issuetype` en Jira) usado al crear tareas desde `incident-triager`, p. ej. `Bug`. Debe existir en el esquema del proyecto. |
| `taskIssueType`  | string | Sí          | Tipo de issue usado al crear tareas manuales con `/crear-tarea`, p. ej. `Task`. Debe existir en el esquema del proyecto. |
| `lock`           | object | Sí          | Bloqueo de tareas en curso. Ver [tracker.lock](#trackerlock).                |
| `transitions`    | object | Sí          | Estados a los que mover el ticket en cada hito. Ver [tracker.transitions](#trackertransitions). |

### `tracker.auth`

| Atributo | Tipo   | Obligatorio | Descripción                                                        |
| -------- | ------ | ----------- | -------------------------------------------------------------------- |
| `email`  | string | Sí          | Nombre de la variable de entorno con el email/usuario de la cuenta.  |
| `token`  | string | Sí          | Nombre de la variable de entorno con el token/API key de acceso.     |

### `mcp`

Bloque común a `tracker`, `repos[].repository` y `repos[].incidentSource`. El
agente se conecta siempre por API directa cuando la sección de credenciales
(`auth`/`token`) está presente; `mcp` solo se usa como fallback cuando no lo
está. No hay fallback silencioso en tiempo de ejecución: si la API falla, el
error se propaga en vez de reintentarse por MCP.

| Atributo    | Tipo   | Obligatorio | Descripción                                                                 |
| ----------- | ------ | ----------- | ---------------------------------------------------------------------------- |
| `command`   | string | No*         | Comando para lanzar el servidor MCP por stdio (p. ej. `npx`, `uvx`).         |
| `args`      | array  | No          | Argumentos del comando anterior.                                             |
| `env`       | object | No          | Variables de entorno adicionales para el proceso del servidor MCP.           |
| `url`       | string | No*         | URL de un servidor MCP remoto (Streamable HTTP). Alternativa a `command`.    |
| `toolNames` | object | No          | Mapa `operación lógica → nombre real de tool`, para servidores no estándar.  |

\* Se requiere `command` o `url` (uno de los dos).

### `tracker.aiAssignee`

Opcional. Segunda señal, alternativa a la label `{aiLabelPrefix}ready`, de que
una tarea está lista para que el agente la trabaje: basta con que el ticket
esté asignado a la persona/cuenta configurada aquí — no hace falta que además
lleve la label. `task-reader` acepta cualquiera de las dos señales, no exige
ambas a la vez.

| Atributo | Tipo   | Obligatorio | Descripción                                                              |
| -------- | ------ | ----------- | --------------------------------------------------------------------------- |
| `email`  | string | No*         | Email de la cuenta asignada, comparado contra `emailAddress` del issue.     |
| `name`   | string | No*         | Nombre visible de la cuenta, comparado contra `displayName` del issue. Sirve de respaldo cuando la configuración de privacidad del sitio Jira oculta `emailAddress`. |

\* Se requiere al menos uno de los dos (`email` o `name`); si están ambos, basta con que coincida uno para dar la tarea por asignada al agente.

### `tracker.query`

| Atributo | Tipo   | Obligatorio | Descripción                                                     |
| -------- | ------ | ----------- | ------------------------------------------------------------------ |
| `jql`    | string | Sí          | Query (JQL en el caso de Jira) que filtra qué tareas recoge el agente. |

### `tracker.lock`

Evita que dos ejecuciones del agente tomen la misma tarea a la vez.

| Atributo      | Tipo   | Obligatorio | Descripción                                              |
| ------------- | ------ | ----------- | ------------------------------------------------------------ |
| `labelPrefix` | string | Sí          | Prefijo de label usado para marcar una tarea como bloqueada. |
| `ttlMinutes`  | number | Sí          | Minutos tras los cuales el bloqueo expira automáticamente.   |

### `tracker.transitions`

Mapea hitos del flujo del agente a estados del tracker.

| Atributo         | Tipo   | Obligatorio | Descripción                                            |
| ---------------- | ------ | ----------- | ----------------------------------------------------------- |
| `onPlanPublished` | string | Sí         | Estado al publicar el plan de la tarea.                     |
| `onMrOpened`      | string | Sí         | Estado al abrir el MR/PR.                                    |
| `onMrMerged`      | string | Sí         | Estado al mergear el MR/PR.                                  |

## `repos`

Lista de repositorios del proyecto. Cada elemento admite:

| Atributo         | Tipo   | Obligatorio | Descripción                                                                 |
| ---------------- | ------ | ----------- | ---------------------------------------------------------------------------- |
| `id`             | string | Sí          | Identificador único del repo dentro del proyecto.                            |
| `tag`            | string | Sí          | Etiqueta que enruta tareas del tracker (vía `tagLabelPrefix`) a este repo.     |
| `repository`     | object | Sí          | Plataforma y acceso al repositorio remoto. Ver [repos[].repository](#reposrepository). |
| `local_path`     | string | Sí          | Ruta local donde el agente clona/opera sobre el repo.                        |
| `designSource`   | object | No          | Fuente de diseño de referencia. Ver [repos[].designSource](#reposdesignsource). |
| `accessibility`  | object | No          | Nivel de conformidad WCAG exigido a este repo. Ver [repos[].accessibility](#reposaccessibility). |
| `incidentSource` | object | No          | Fuente de incidencias de producción. Ver [repos[].incidentSource](#reposincidentsource). |
| `databases`      | array  | No          | Bases de datos del repo. Ver [repos[].databases](#reposdatabases).            |
| `deployment`     | object | No          | Cómo se despliega el repo. Ver [repos[].deployment](#reposdeployment).        |
| `ci`             | object | No          | Pipeline de CI del repo. Ver [repos[].ci](#reposci).                          |

### `repos[].repository`

| Atributo  | Tipo   | Obligatorio | Descripción                                                    |
| --------- | ------ | ----------- | ------------------------------------------------------------------- |
| `type`    | string | Sí          | Plataforma del repositorio. Adapters soportados: `gitlab`, `github`. |
| `baseUrl` | string | Sí          | URL base de la instancia (GitLab/GitHub).                            |
| `token`   | string | No          | Nombre de la variable de entorno con el token de acceso a la API directa. |
| `mcp`     | object | No          | Conexión MCP, usada solo si no hay `token`. Ver [mcp](#mcp).         |
| `path`    | string | Sí          | Ruta del repo en la plataforma (namespace/proyecto).                 |

### `repos[].designSource`

Opcional. Fuente de diseño usada como referencia de UI/UX al implementar.

| Atributo    | Tipo   | Obligatorio | Descripción                                                |
| ----------- | ------ | ----------- | --------------------------------------------------------------- |
| `type`      | string | Sí          | Fuente de diseño. Adapter soportado: `figma`.                    |
| `token`     | string | Sí          | Nombre de la variable de entorno con el token de acceso.         |
| `fileKeys`  | array  | Sí          | Claves de los archivos de diseño relevantes para este repo.      |

### `repos[].accessibility`

Opcional. Solo aplica a repos frontend (`tag` con UI propia: `web`,
`app-rn`, `app-ios`, `app-android`, `tv-web`, `tv-native`, `cms`, `desktop`).
Si está presente, `factory` autorrevisa el diff contra la skill
`accessibility` (`.claude/skills/accessibility/`) al nivel indicado, igual
que ya hace con `security`/`performance`.

| Atributo | Tipo   | Obligatorio | Descripción                                                              |
| -------- | ------ | ----------- | --------------------------------------------------------------------------- |
| `level`  | string | Sí          | Nivel de conformidad WCAG objetivo: `A`, `AA` o `AAA`.                       |

### `repos[].incidentSource`

Opcional. Fuente de incidencias en producción; el agente las sincroniza como
nuevas tareas del tracker cuando superan los umbrales configurados.

| Atributo             | Tipo   | Obligatorio | Descripción                                                      |
| --------------------- | ------ | ----------- | ----------------------------------------------------------------- |
| `type`                | string | Sí          | Fuente de incidencias. Adapter soportado: `sentry`.                |
| `organizationSlug`    | string | Sí          | Slug de la organización en la plataforma.                          |
| `projectSlug`         | string | Sí          | Slug del proyecto en la plataforma.                                 |
| `token`               | string | No          | Nombre de la variable de entorno con el token de acceso a la API directa. |
| `mcp`                 | object | No          | Conexión MCP, usada solo si no hay `token`. Ver [mcp](#mcp).        |
| `minLevel`            | string | Sí          | Severidad mínima a partir de la cual se crea una tarea (p. ej. `error`). |
| `minEventCount`       | number | Sí          | Nº mínimo de ocurrencias del error para considerarlo relevante.     |
| `maxNewTasksPerSync`  | number | Sí          | Tope de tareas nuevas creadas por cada sincronización.              |

### `repos[].databases`

Opcional. Lista de bases de datos del repo (puede tener más de una). El
agente solo escribe y mantiene migraciones/modelos con la herramienta
configurada; nunca las aplica contra una base de datos compartida o de
producción — `connectionEnvVar` debe apuntar siempre a una instancia
local/de test.

| Atributo           | Tipo   | Obligatorio | Descripción                                                                 |
| ------------------- | ------ | ----------- | ---------------------------------------------------------------------------- |
| `id`                | string | Sí          | Identificador único de la base de datos dentro del repo.                     |
| `type`              | string | Sí          | Motor de base de datos: `postgres`, `mysql`, `mongodb`, `sqlite`, `other`.    |
| `migrationTool`     | string | Sí          | Herramienta de migraciones ya usada por el repo: `prisma`, `knex`, `typeorm`, `flyway`, `django`, `other`. |
| `connectionEnvVar`  | string | Sí          | Nombre de la variable de entorno con la cadena de conexión. **Solo local/test**, nunca una instancia compartida o de producción. |

### `repos[].deployment`

Opcional. Cómo se despliega el repo. El agente mantiene estos artefactos como
código (Dockerfile, manifests, stage de deploy del pipeline); nunca ejecuta
un despliegue real, ni siquiera a un entorno de staging.

| Atributo       | Tipo   | Obligatorio | Descripción                                                              |
| -------------- | ------ | ----------- | --------------------------------------------------------------------------- |
| `provider`     | string | Sí          | `docker`, `vercel`, `netlify`, `aws`, `kubernetes`, `other`.                 |
| `artifactPath` | string | No          | Ruta del artefacto principal (`Dockerfile`, `vercel.json`, `infra/`, ...).   |
| `notes`        | string | No          | Contexto adicional en texto libre para esta configuración de despliegue.    |

### `repos[].ci`

Opcional. Pipeline de integración continua del repo. El agente solo consulta
el estado del último build de la rama de una tarea; nunca dispara builds ni
despliegues desde aquí.

| Atributo   | Tipo   | Obligatorio | Descripción                                                                 |
| ---------- | ------ | ----------- | ---------------------------------------------------------------------------- |
| `type`     | string | Sí          | Tipo de CI. Adapter soportado: `jenkins`.                                     |
| `baseUrl`  | string | Sí          | URL base de la instancia de Jenkins.                                         |
| `auth`     | object | No          | `user`/`token`: nombres de las variables de entorno con las credenciales.     |
| `mcp`      | object | No          | Conexión MCP, usada solo si no hay `auth`. Ver [mcp](#mcp).                   |
| `jobPath`  | string | Sí          | Ruta del job en Jenkins. Se asume pipeline multibranch: el agente añade `/job/<rama>` internamente para consultar una rama concreta. |

## `approvals`

Política de riesgo y aprobación humana antes de continuar el flujo.

| Atributo               | Tipo   | Obligatorio | Descripción                                                          |
| ----------------------- | ------ | ----------- | ------------------------------------------------------------------------- |
| `defaultRisk`           | string | Sí          | Riesgo por defecto de una tarea (p. ej. `low`, `medium`, `high`, `critical`). |
| `riskOverrides`         | object | No          | Mapa `área → riesgo` que sobreescribe el riesgo por defecto para esa área. |
| `requireApprovalAbove`  | string | Sí          | Nivel de riesgo a partir del cual se exige aprobación humana antes de continuar. |
| `approvalLabelPrefix`   | string | Sí          | Prefijo de label que un humano añade al ticket para aprobar el plan de una tarea con riesgo por encima de `requireApprovalAbove`. El agente publica el plan y espera esta label antes de empezar a escribir código; sin ella, la tarea queda detenida en ese punto y el agente continúa con la siguiente. |

## `branchNaming`

| Atributo  | Tipo   | Obligatorio | Descripción                                                                 |
| --------- | ------ | ----------- | ---------------------------------------------------------------------------- |
| `pattern` | string | Sí          | Plantilla del nombre de rama. Placeholders disponibles: `{type}`, `{jiraKey}`, `{slug}`. |

## `concurrency`

| Atributo             | Tipo   | Obligatorio | Descripción                                              |
| --------------------- | ------ | ----------- | ------------------------------------------------------------- |
| `maxConcurrentTasks`  | number | Sí          | Nº máximo de tareas que el agente procesa en paralelo para este proyecto. |

## `schedule`

Opcional. Solo relevante cuando `/iniciar` se ejecuta de forma recurrente
(p. ej. una rutina en la nube que lo relanza cada hora). Si un proyecto no
tiene `schedule`, se procesa en cualquier ejecución, a cualquier hora — el
campo no afecta a una invocación manual de `/iniciar <nombre>`, solo permite
que una ejecución periódica se salte el proyecto fuera de su ventana.

| Atributo    | Tipo    | Obligatorio | Descripción                                                              |
| ----------- | ------- | ----------- | ------------------------------------------------------------------------- |
| `days`      | string  | Sí          | `weekdays` (lunes a viernes) o `all` (toda la semana).                     |
| `hours`     | string  | Sí          | Ventana horaria en formato `HH:MM-HH:MM`, hora local de `timezone`.        |
| `timezone`  | string  | Sí          | Zona horaria IANA (p. ej. `Europe/Madrid`) en la que se evalúan `days`/`hours`. |
