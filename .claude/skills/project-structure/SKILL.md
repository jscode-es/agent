---
name: project-structure
description: Use before creating, moving, or renaming any file/folder inside src/ (or su equivalente nativo) de un repo gestionado por agent. Define la estructura canónica de carpetas por tipo de proyecto (repos[].tag en project.yaml) para que todas las tareas coloquen el código nuevo en el mismo sitio, sin importar qué tarea o qué ejecución del agente lo haga. Triggers: "dónde va este componente/pantalla/servicio", "estructura de carpetas", "crear un nuevo módulo/feature", o cualquier `mkdir`/creación de archivo bajo src/ en un repo de producto.
---

# Estructura de `/src` por tipo de proyecto

Cada repo gestionado por `agent` declara su `tag` en `projects/<nombre>/project.yaml`
(`repos[].tag`, ver [docs/config.md](../../../docs/config.md)). Este skill fija
la convención de carpetas esperada dentro de `src/` para cada `tag`, para que
el código que genera el agente sea indistinguible en estructura de si lo
hubiera escrito siempre la misma persona.

## Cómo usar esto

1. Identifica el `tag` del repo sobre el que vas a trabajar (`repos[].tag` en
   el `project.yaml` del proyecto).
2. Lee `references/<tag>.md` **antes** de crear el primer archivo nuevo de la
   tarea.
3. Si el repo ya tiene una estructura real bajo `src/` que **difiere** de la
   convención propuesta aquí: sigue la estructura ya existente en el repo, no
   la fuerces a cambiar como efecto secundario de la tarea. Estas
   convenciones son el punto de partida para repos nuevos o para decidir
   dónde va algo ambiguo — no una migración a imponer sobre código ya
   organizado de otra forma. Si ves una inconsistencia real, coméntala en el
   plan de la tarea en vez de resolverla tú solo.
4. Estas convenciones son una propuesta inicial (no auditada aún contra
   repos reales); ajústalas en el `references/<tag>.md` correspondiente en
   cuanto el usuario confirme o corrija algo para un `tag` concreto.

## Tags cubiertos

`web`, `app-rn`, `app-ios`, `app-android`, `tv-web`, `tv-native` y
`desktop` renderizan UI propia con código y comparten las mismas
categorías conceptuales que `web` (`ui`, `layouts`, `features`, `hooks`,
`stores`, `providers`, `i18n`, `utils`, `lib`, `themes`, `types`),
adaptadas a la convención de carpetas de su lenguaje o framework — cada
referencia indica la equivalencia con la carpeta de `web` correspondiente.
`common`, `backend` y `cms` tienen una estructura propia, no derivada de
`web` (el CMS del proyecto es Directus, sin código de UI propio que
escribir).

| `tag`         | Stack asumido                          | Referencia                                |
| ------------- | --------------------------------------- | ------------------------------------------ |
| `web`         | Next.js (App Router) / React            | [references/web.md](references/web.md)               |
| `app-rn`      | React Native                            | [references/app-rn.md](references/app-rn.md)          |
| `app-ios`     | Swift / SwiftUI nativo                  | [references/app-ios.md](references/app-ios.md)         |
| `app-android` | Kotlin / Jetpack Compose nativo         | [references/app-android.md](references/app-android.md)    |
| `tv-web`      | Web app para Smart TV (Tizen/webOS/HTML5) | [references/tv-web.md](references/tv-web.md)          |
| `tv-native`   | Android TV / tvOS nativo                | [references/tv-native.md](references/tv-native.md)       |
| `desktop`     | Electron / TypeScript                   | [references/desktop.md](references/desktop.md)         |
| `cms`         | Panel/backoffice headless (Directus)    | [references/cms.md](references/cms.md)             |
| `backend`     | Servicio backend (Node.js)              | [references/backend.md](references/backend.md)         |
| `common`      | Librería/paquete compartido             | [references/common.md](references/common.md)          |
