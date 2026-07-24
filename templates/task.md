# Plantilla de tarea AI-ready

Copia esto en la descripción de la tarea Jira. Cuanto más completa esté, menos
preguntas bloqueantes generará `task:read` y antes podrá `agent` empezar a
trabajarla.

No autoetiquetes la tarea como `ai:ready` al crearla, ni la asignes todavía a
la cuenta de `tracker.aiAssignee` si el proyecto la tiene configurada. Ambas
son señales alternativas — basta una de las dos — de que lo de abajo está
completo y decidido; se marcan deliberadamente al terminar de rellenar esta
plantilla, no antes.

---

## Contexto

<!-- Por qué existe esta tarea y qué problema resuelve. -->

## Objetivo

<!-- Resultado concreto que debe quedar disponible al terminar. -->

## Alcance incluido

<!-- Comportamientos, pantallas, endpoints, plataformas y casos cubiertos. -->

## Fuera de alcance

<!-- Qué NO debe tocarse en esta tarea, aunque esté relacionado. -->

## Criterios de aceptación

<!-- Given/When/Then o checklist verificable. Sin esto, agent no puede
     empezar: es la fuente de verdad del plan técnico y de los tests. -->

- [ ]
- [ ]

## Diseño y referencias

<!-- URL de Figma (archivo, página, frame, estado), documentación, contratos
     de API, decisiones de arquitectura ya tomadas. Si no aplica diseño
     visual, decirlo explícitamente ("sin diseño Figma asociado"). -->

## Dependencias

<!-- Otras tareas Jira, assets, endpoints, permisos o decisiones previas de
     las que depende esta tarea. Enlázalas con el campo "depende de" de Jira,
     no solo en texto. -->

## Requisitos no funcionales

<!-- Seguridad, accesibilidad, rendimiento, analítica, observabilidad, i18n
     — solo lo que aplique a esta tarea concreta. -->

## Estrategia de pruebas

<!-- Unitarias, integración, E2E, dispositivos o navegadores afectados. -->

## Definición de terminado

<!-- Código, pruebas, documentación, revisión y despliegue requeridos para
     considerar esto realmente cerrado. -->

---

## Campos/labels obligatorios (fuera de la descripción)

| Campo              | Valores                                                                                                 | Obligatorio para que `task:read` la acepte        |
| ------------------ | -------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| `tag:<plataforma>` | `web`, `app-rn`, `app-ios`, `app-android`, `tv-web`, `tv-native`, `cms`, `backend`, `common`, `desktop` | Sí                                                  |
| `risk:<nivel>`     | `low`, `medium`, `high`, `critical`                                                                     | Solo si difiere del `defaultRisk` del proyecto     |
| `ai:<estado>`      | `ready` (el resto del flujo se detiene en cualquier otro valor o ausencia), **o** asignar el ticket a la cuenta de `tracker.aiAssignee` si el proyecto la tiene configurada | Sí (una de las dos), y solo cuando todo lo de arriba esté completo |

Una tarea sin `ai:ready` **ni** asignación a `tracker.aiAssignee` nunca se
asume lista, aunque la descripción parezca completa — son las dos únicas
señales que `task-reader` acepta, y basta con una de ellas.
