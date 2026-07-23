# agent

Agente (y potencialmente multiagente) que automatiza el flujo de trabajo de un
desarrollador de software: desde que una tarea aparece en el tracker hasta que
el cambio queda mergeado, pasando por diseño, incidencias en producción y
aprobaciones según el riesgo.

Cada proyecto real que gestiona `agent` vive en `projects/<nombre>/project.yaml`
y es 100% autocontenido: su propio tracker, sus propios repositorios, su propia
fuente de diseño y de incidencias. No hay configuración compartida entre
proyectos ni credenciales en texto plano — las credenciales viven en variables
de entorno (ver `.env.example`); en `project.yaml` solo se referencian por nombre.

## Flujo

1. **Iniciar** un proyecto con `/iniciar <nombre>` (o todos con `/iniciar todos`),
   ver `.claude/commands/`.
2. El agente carga `projects/<nombre>/project.yaml` y resuelve sus credenciales
   desde el entorno.
3. Consulta el **tracker** (p. ej. Jira) con la query configurada para obtener
   las tareas pendientes.
4. Para cada tarea, identifica el/los repos afectados (por `tag`), crea rama
   siguiendo `branchNaming.pattern`, y ejecuta el trabajo de desarrollo sobre
   `local_path`, usando la carpeta `agent/` de ese repo como zona de trabajo
   (ver [Carpeta `agent/` en cada repositorio](#carpeta-agent-en-cada-repositorio)).
5. Si el repo tiene `designSource` (p. ej. Figma), lo usa como referencia de
   UI/UX durante la implementación.
6. Si el repo tiene `incidentSource` (p. ej. Sentry), sincroniza incidencias
   por encima de los umbrales configurados como nuevas tareas del tracker.
7. Evalúa el **riesgo** de la tarea (`approvals.defaultRisk`, con overrides por
   área) y decide si requiere aprobación humana antes de continuar
   (`requireApprovalAbove`).
8. Abre el MR/PR, transiciona el ticket en el tracker según el ciclo
   (`onPlanPublished` → `onMrOpened` → `onMrMerged`) y documenta lo realizado.
9. Respeta `concurrency.maxConcurrentTasks` para no procesar más tareas en
   paralelo de las soportadas, y usa el `lock` del tracker (labels con TTL)
   para evitar que dos ejecuciones tomen la misma tarea.

## Estructura del repo

```
projects/<nombre>/project.yaml   Configuración autocontenida de cada proyecto
projects/_example/                Plantilla comentada (ignorada al listar proyectos)
scripts/adapters/                 Integraciones: git, github, gitlab, jira, sentry, ollama
scripts/cli/                      Punto de entrada del agente
.claude/commands/                 Comandos como /iniciar
docs/                             Documentación adicional del proyecto
```

## Configuración de un proyecto (`project.yaml`)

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

## Estado

La estructura de proyectos, el formato de `project.yaml` y los adapters
(`scripts/adapters/`: git, github, gitlab, jira, sentry, ollama) están
implementados. El CLI (`scripts/cli/`) que orquesta el flujo completo está
aún por implementar.
