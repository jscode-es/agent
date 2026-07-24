# Evaluación del experimento: agente de desarrollo automatizado

> Informe de negocio, sin lenguaje técnico. Objetivo: que cualquier persona
> del equipo (no solo perfiles técnicos) entienda qué hace este sistema, qué
> control tiene el equipo humano sobre él, y cuándo conviene usarlo.

## Resumen ejecutivo

Hemos probado un sistema (`agent`) que coge una tarea ya escrita en el
gestor de tareas (Jira) y, de forma automática, la convierte en una
propuesta de código lista para revisar: analiza la tarea, escribe un plan,
implementa el cambio, lo verifica funcionando de verdad, y abre una
solicitud de revisión (Pull Request) para que una persona la revise y decida
si se incorpora.

**No sustituye a los desarrolladores.** Nunca decide por sí solo que un
cambio se incorpora al producto ni lo pone en producción — eso lo hace
siempre una persona. Lo que hace es absorber la parte mecánica y repetitiva
del trabajo (seguir la convención de carpetas, no olvidarse de revisar
seguridad, escribir un buen mensaje de commit, abrir el PR con contexto),
para que ese tiempo se dedique a lo que de verdad requiere criterio humano.

**Hallazgo principal de esta evaluación:** en tareas muy sencillas, el
agente puede tardar más tiempo de reloj que un desarrollador experimentado
haciendo lo mismo a mano. No es un fallo del sistema — es una consecuencia
directa de cómo está diseñado (varias fases secuenciales, cada una con sus
propias comprobaciones). Más abajo se explica por qué, con un caso real
observado, y se dan criterios claros de cuándo compensa usarlo y cuándo no.

## Qué problema intenta resolver

Convertir una tarea bien escrita en un PR implica una secuencia de pasos
mecánicos que se repiten siempre igual: leer el ticket, decidir un plan,
tocar los archivos correctos, seguir las convenciones del proyecto, no
romper nada de seguridad ni de rendimiento, escribir un commit claro, abrir
el PR con contexto. Es trabajo real y necesario, pero no es donde un
desarrollador aporta más valor — es el mismo procedimiento, tarea tras
tarea. El agente se encarga de esa parte repetitiva; las decisiones que
importan de verdad (si el riesgo es aceptable, si el PR se mergea, si algo
se despliega) las sigue tomando siempre una persona.

## Cómo funciona el flujo

Cada tarea pasa por una cadena de fases, una detrás de otra. Cada fase tiene
un trabajo concreto y un motivo claro para parar si algo no está bien —
nunca sigue adelante "a ciegas".

```mermaid
flowchart LR
    A["1. Lectura\nde la tarea"] --> B["2. Plan\ntécnico"]
    B -->|"riesgo alto\nsin aprobar"| S1["⏸ Se detiene,\nespera aprobación humana"]
    B -->|"aprobado o\nriesgo bajo"| C["3. Implementación\ndel código"]
    C -->|"falla calidad"| S2["⏸ Se detiene,\nno pasa a QA"]
    C -->|"calidad OK"| D["4. Verificación\nen vivo (QA)"]
    D -->|"no cumple\ncriterios"| S3["⏸ Se detiene,\nno se commitea"]
    D -->|"cumple"| E["5. Commit"]
    E --> F["6. Apertura\ndel PR"]
    F --> G(["Persona revisa\ny decide mergear"])
```

| Fase | Qué hace, en lenguaje llano | Cuándo se detiene |
| --- | --- | --- |
| **1. Lectura de la tarea** | Consulta el gestor de tareas y comprueba que la tarea tiene luz verde explícita para que el agente la toque (una etiqueta concreta o estar asignada a la cuenta del agente). | Si la tarea no tiene esa luz verde, simplemente no la toca. |
| **2. Plan técnico** | Lee la tarea completa y escribe, en el propio ticket, cómo piensa resolverla — visible para cualquier persona del equipo antes de que se escriba una sola línea de código. | Si la tarea es de riesgo alto (p. ej. toca pagos o autenticación), se detiene aquí hasta que una persona la aprueba explícitamente. |
| **3. Implementación** | Escribe el código siguiendo las convenciones del proyecto, y se autorevisa contra seguridad, rendimiento y accesibilidad. Corre también las comprobaciones automáticas ya configuradas en el proyecto (tests, linter, etc.). | Si alguna de esas comprobaciones falla, no continúa — no se "arregla" bajando el listón. |
| **4. Verificación en vivo (QA)** | Levanta la aplicación de verdad y comprueba que lo pedido funciona — capturas de pantalla en una web, o la petición y respuesta reales contra una API en un backend. No se fía de "debería funcionar". | Si algún criterio de aceptación no se cumple contra la app real, no continúa. |
| **5. Commit** | Redacta el mensaje del commit siguiendo un formato estándar y sube la rama. | No se detiene — solo actúa si todo lo anterior ha pasado. |
| **6. Apertura del PR** | Abre la solicitud de revisión con el contexto de la tarea y comprueba el estado de los tests automáticos del proyecto (CI) si existen. | Nunca mergea ni despliega — su trabajo termina aquí. |

A partir de ahí, el ciclo vuelve a manos humanas: alguien revisa el PR y
decide si se incorpora. El agente no interviene en esa decisión ni en el
despliegue posterior.

Además de este ciclo por tarea, hay una pieza independiente
(`incident-triager`) que convierte errores reales de producción (capturados
por la herramienta de monitorización) en tareas nuevas del gestor de
tareas — pero no las marca automáticamente como listas para el agente; eso
también lo decide una persona.

## El control humano en cada punto

El diseño parte de una regla simple: **el agente propone, la persona
dispone**, en todo lo que no se puede deshacer fácilmente.

- **Nada empieza sin permiso explícito.** Una tarea no se toca hasta que
  alguien la marca deliberadamente como lista para el agente.
- **El riesgo alto para en seco.** Si una tarea toca algo delicado (pagos,
  autenticación...), el agente publica su plan y espera aprobación humana
  antes de escribir una sola línea de código.
- **Todo lo que se verifica, se enseña.** La fase de QA no dice "confía en
  mí" — adjunta al ticket la evidencia real (capturas, o la respuesta real
  del servidor) de que el criterio se cumple.
- **El merge y el despliegue son siempre de una persona.** El agente abre el
  PR y ahí termina. Nunca mergea, nunca despliega (ni siquiera a un entorno
  de pruebas compartido), nunca fuerza cambios sobre el historial de git.
- **Las credenciales nunca pasan por el agente en texto plano.** Se leen
  desde variables de entorno, nunca se escriben en código, commits ni
  comentarios.

## Caso real observado: tarea EX-16 (scaffold inicial de la web)

Para esta evaluación se ejecutó una tarea real de baja complejidad: crear el
esqueleto inicial de un proyecto web (equivalente a lo que un desarrollador
haría ejecutando una plantilla estándar y ajustando un par de detalles).

Cronología real, tomada directamente del historial de cambios del
repositorio:

| Hora | Evento |
| --- | --- |
| 11:01 | Arranca la implementación: se crea el repositorio local y la rama de trabajo. |
| 11:11 | Scaffold generado, alias de configuración ajustados, corrección de accesibilidad aplicada, comprobaciones automáticas (tipos, linter, build) verdes. |
| 11:18 | Repositorio consolidado tras las comprobaciones finales. |

**Duración total: ~17 minutos** para una tarea que, en esencia, consiste en
ejecutar un generador de proyecto estándar y tocar dos archivos de
configuración — algo que un desarrollador con experiencia en el stack
podría completar en unos pocos minutos.

### Por qué tarda más que un humano en una tarea así

No es que el agente sea lento ejecutando comandos; es que **hace más pasos
de los estrictamente necesarios para el caso más simple**, porque el mismo
procedimiento tiene que servir también para tareas complejas:

1. **Redacta y publica un plan por escrito** antes de tocar código, aunque
   la tarea sea trivial y el plan sea casi obvio.
2. **Corre el mismo conjunto de autorevisiones** (seguridad, rendimiento,
   accesibilidad) en toda tarea, aunque en un scaffold inicial la mayoría
   concluyan "no aplica" — esa conclusión también hay que razonarla y
   dejarla escrita.
3. **Verifica en vivo** (levantar la app, comprobar que arranca) igual que
   lo haría en una tarea con lógica de negocio real.
4. **Documenta cada paso** en un historial auditable, para que cualquier
   persona pueda entender después qué se hizo y por qué.
5. Cada una de estas fases es una consulta a un modelo de lenguaje, con su
   propio tiempo de respuesta — no es instantáneo como ejecutar un script.

Un humano, en una tarea que reconoce como trivial, salta directamente al
paso 3 (ejecutar el comando) y se salta mentalmente el resto porque ya sabe
que no aplica. El agente no puede "saber" eso de antemano sin comprobarlo —
y comprobarlo con disciplina es precisamente lo que lo hace fiable en tareas
donde un humano sí se saltaría algo importante por prisa o rutina.

## Cuándo usar el agente y cuándo no

| Usar el agente | Preferir un humano |
| --- | --- |
| Tareas repetitivas y bien definidas, con criterios de aceptación claros (CRUD, pantallas nuevas siguiendo un patrón ya existente, ajustes de un flujo conocido). | Tareas triviales de segundos (cambiar un texto, un color, una constante) — el propio proceso de plan + revisión + QA cuesta más que el cambio. |
| Tareas de bajo riesgo, con volumen alto (varios tickets similares en la cola), donde ahorrar disciplina humana repetitiva compensa el tiempo de reloj. | Decisiones de diseño ambiguas, sin criterios de aceptación claros — el agente necesita un ticket completo; si tiene que adivinar, no debe avanzar. |
| Tareas fuera de horario o mientras el equipo está en otra cosa — el tiempo de reloj no compite con nadie. | Tareas de alto riesgo bajo presión de tiempo — el gate de aprobación añade una espera humana intencionada, no pensada para urgencias. |
| Corrección de incidencias ya triadas y bien descritas, donde seguir el procedimiento estándar (reproducir, corregir, verificar) es exactamente lo que aporta valor. | Trabajo exploratorio o de investigación técnica (probar una librería nueva, evaluar una arquitectura) — no es una tarea con criterios de aceptación verificables. |
| Cuando se quiere garantizar que **nunca** se olvida el checklist de seguridad/accesibilidad/rendimiento, incluso en tareas rutinarias donde un humano cansado podría saltárselo. | Tareas muy pequeñas pero muy urgentes — un hotfix de producción sigue siendo más rápido a mano. |

**Regla práctica:** cuanto más pequeña y trivial es la tarea, peor es el
ratio tiempo-ahorrado / tiempo-invertido del agente. Cuanto más repetitiva,
grande o propensa a errores por rutina humana, mejor ese ratio. El valor no
está en la velocidad bruta en una tarea aislada, sino en la consistencia
sostenida en un volumen de tareas, y en liberar tiempo humano de lo mecánico
hacia lo que requiere criterio.

## Tecnologías utilizadas

- **Motor de ejecución:** Claude Code (Anthropic), como sistema
  multiagente — cada fase del flujo es un subagente independiente con un
  encargo concreto.
- **Lenguaje e infraestructura del propio sistema `agent`:** Node.js 20+ y
  TypeScript.
- **Integraciones con herramientas ya existentes en la empresa** (el agente
  no sustituye ninguna herramienta, se conecta a las que ya se usan):
  - **Jira** — gestor de tareas: lee tickets, publica el plan como
    comentario, cambia el estado del ticket en cada hito.
  - **GitHub / GitLab** — control de versiones: abre el PR/MR, comenta,
    etiqueta.
  - **Jenkins** — solo lectura: consulta el estado del último build de una
    rama, nunca dispara builds ni despliegues.
  - **Sentry** — monitorización de errores en producción: fuente de las
    incidencias que se convierten en tareas nuevas.
  - **Ollama** (modelo de lenguaje local) — disponible como alternativa
    barata para tareas menores del propio sistema; documentado pero no
    activado todavía en el flujo actual.
- **Modo de conexión:** cada integración usa la API directa del servicio
  cuando hay credenciales configuradas, y solo cae a un protocolo
  alternativo (MCP) si no las hay — nunca mezcla ambas para el mismo caso,
  de forma que un fallo real no se disfraza de éxito silencioso.

## Repositorios implicados

- **`agent`** (este repositorio) — el propio sistema: la configuración de
  cada proyecto gestionado, los subagentes de cada fase, los checklists de
  calidad, y las integraciones con Jira/GitHub/Jenkins/Sentry. No contiene
  código de producto de ningún proyecto — es la "fábrica", no lo que
  fabrica.
- **`jscode-es/miattv`** (repo `web`, alojado en GitHub) — el proyecto real
  usado en esta evaluación: la web de MiatTV, sobre la que el agente ha
  ejecutado la tarea de ejemplo (EX-16, scaffold inicial con Next.js,
  TypeScript y accesibilidad nivel AA). El gestor de tareas de este
  proyecto es Jira (proyecto `EX`), en `jscode-team.atlassian.net`.

Cada proyecto gestionado por el agente (como MiatTV) es autocontenido: tiene
su propio tracker, sus propios repositorios y su propia política de riesgo,
sin compartir configuración ni credenciales con otros proyectos.

## Conclusión

El experimento funciona como está diseñado: produce un PR revisable a
partir de un ticket, sin tomar nunca la decisión final de incorporarlo. La
observación de que una tarea sencilla tarda "bastantes minutos" es real y
esperable — es el coste de aplicar siempre el mismo procedimiento
disciplinado, incluso cuando el caso concreto no lo necesitaría. Ese coste
se diluye cuanto mayor es el volumen de tareas y cuanto más repetitivo o
propenso a descuidos humanos es el trabajo; en cambio, en cambios triviales
y puntuales, sigue siendo más rápido que lo haga una persona directamente.

La recomendación práctica es usar el agente como una cola de fondo para
tareas bien descritas y de riesgo conocido — no como sustituto de un
desarrollador resolviendo algo en caliente.
