# `cms` — Panel/backoffice (Directus)

Directus es un CMS headless: el admin (listados, formularios, roles) lo
sirve el propio Directus a partir del schema de la base de datos, no hay
código de UI propio que escribir para eso. Por tanto este repo **no**
sigue la estructura de [web](web.md) — no hay `src/`, `components/` ni
`app/`. Lo que vive en el repo es la extensibilidad de Directus y el
versionado de su configuración:

```
extensions/
  interfaces/<name>/       Custom interfaces (inputs) para el editor de contenido.
  displays/<name>/         Custom displays: cómo se renderiza un valor en listados.
  layouts/<name>/          Layouts custom para las vistas de colección.
  modules/<name>/          Módulos custom en el menú lateral (páginas propias del admin).
  panels/<name>/           Paneles custom para dashboards de Insights.
  endpoints/<name>/        Endpoints REST/GraphQL custom montados sobre la API de Directus.
  hooks/<name>/            Hooks de eventos (filter/action) sobre el ciclo de vida de Directus.
  operations/<name>/       Operations custom para Flows.
  bundles/<name>/          Varias extensions relacionadas empaquetadas juntas.
snapshots/                 Snapshot del schema (colecciones, campos, relaciones, permisos), versionado con `directus schema snapshot`.
templates/                 Plantillas de email (invitaciones, Flows).
```

- Cada extensión (`extensions/<tipo>/<name>/`) es un paquete independiente
  con su propio `package.json` y entry point `src/index.ts`; no se
  comparte código entre extensiones salvo vía un paquete común publicado.
- El modelo de datos (colecciones, campos, relaciones, permisos) vive en la
  base de datos de Directus, no como código; se versiona exportando un
  snapshot a `snapshots/` tras cada cambio de schema — es el único rastro
  en el repo de una colección nueva o modificada.
- Lógica de negocio custom (validaciones complejas, integraciones
  externas, side effects) va en `hooks/` (reacciona a eventos) o
  `endpoints/` (expone API propia), nunca parcheando el core de Directus.
- Antes de crear una extensión nueva, comprueba si un [extension oficial o
  de la comunidad](https://directus.io/marketplace) ya cubre la necesidad.
