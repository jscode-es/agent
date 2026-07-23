# `backend` — Servicio backend (Nestjs, Express, Fastify, etc.)

```
src/
  modules/                Módulos de negocio, cada uno con su propio contexto.
    <feature>/            Módulo de feature concreta.
      application/         Casos de uso y lógica de aplicación.
      domain/              Entidades, agregados y lógica de dominio.
        dtos/                DTOs de la feature.
        entities/            Entidades de dominio.
        value-objects/       Objetos de valor de dominio.
      infrastructure/        Implementación de repositorios, servicios externos y adaptadores.
        <feature>.get.controller.ts  Controlador para GET de la feature.
        <feature>.post.controller.ts Controlador para POST de la feature.
        <feature>.put.controller.ts  Controlador para PUT de la feature.
        <feature>.delete.controller.ts Controlador para DELETE de la feature.
        <feature>.query.controller.ts Controlador para consultas complejas de la feature.
      <feature>.module.ts  Módulo de Nestjs que agrupa los providers del módulo.
    modules.module.ts      Módulo de Nestjs que agrupa todos los módulos de negocio.
  server/
    routes/                 Rutas HTTP (Express, Fastify, etc.).
    guards/                Middlewares de seguridad y validación de requests.
    pipelines/             Middlewares de procesamiento de requests (logging, métricas, etc.).
  types/
  app.module.ts            Módulo raíz de Nestjs que importa todos los módulos y configura el servidor.
```

- Dirección de dependencias: `routes` → `controllers` → `services` →
  `repositories`. Un `service` nunca importa nada de `routes/` ni
  `controllers/`.
- Solo `repositories/` conoce el detalle de la base de datos; `services/` no
  debe construir queries directamente.

## Migraciones y modelos de datos

Si el repo declara `repos[].databases[]` en su `project.yaml` (ver
[docs/config.md](../../../../docs/config.md)), las migraciones y modelos
viven donde la herramienta configurada en `migrationTool` los genera por
defecto — no inventes una carpeta propia dentro de `src/`:

| `migrationTool` | Convención                                              |
| ---------------- | -------------------------------------------------------- |
| `prisma`         | `prisma/schema.prisma` + `prisma/migrations/`             |
| `knex`           | `migrations/` (+ `seeds/` si el repo ya los usa)          |
| `typeorm`        | `src/migrations/` + entidades junto a su módulo en `domain/entities/` |
| `flyway`         | `src/main/resources/db/migration/` (o la ruta que ya use el repo) |
| `django`         | `<app>/migrations/`                                       |
| `other`          | Sigue la convención ya existente en el repo; si no hay ninguna, pregunta antes de inventar una. |

El agente solo aplica migraciones contra `databases[].connectionEnvVar`
(siempre local/test) para validar su propio trabajo — nunca contra una base
de datos compartida o de producción (ver `CLAUDE.md`).
