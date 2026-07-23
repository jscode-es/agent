# `app-android` — Kotlin / Jetpack Compose nativo

Mismas categorías que [web](web.md), adaptadas a la convención de Android
y a la arquitectura por capas (`ui` → `domain` → `data`). La raíz de
código sigue siendo `src/main/java/<paquete>/` (o
`src/main/kotlin/<paquete>/`); trátala como el `src/` de este documento.

```
src/main/java/<paquete>/
  App.kt                  Application class, setup de DI (Hilt/Koin) (equivalente a `app/` de web).
  feature/<feature>/
    ui/                    Composables y ViewModel de la feature (equivalente a `components/features/<feature>/`).
    domain/                Casos de uso (use cases).
    data/                  Repositorios y fuentes de datos de la feature.
  core/
    ui/                    Theme, componentes Compose reutilizables (equivalente a `components/ui/`).
    layout/                Layouts de pantalla y de sección compartidos (equivalente a `components/layouts/`).
    navigation/            Grafo de navegación y tipado de rutas.
    store/                 Estado compartido entre features (equivalente a `stores/`).
    di/                    Módulos de inyección de dependencias compartidos (equivalente a `providers/`).
    i18n/                  Recursos de idioma y formateo de fechas/números.
    network/               Cliente API, interceptors (equivalente a `lib/`).
    database/              Room: entidades y DAOs compartidos.
  common/                  Utilidades compartidas sin dominio propio (equivalente a `utils/`).
```

- Capas dentro de cada `feature/<feature>/`: `ui` depende de `domain`,
  `domain` depende de `data` — nunca al revés.
- Un componente Compose entra en `core/ui/` solo si no pertenece al dominio
  de ninguna feature concreta.
- `core/store/` es para estado compartido entre varias features; el estado
  local de una sola feature vive en su propio `ViewModel` dentro de
  `feature/<feature>/ui/`.
