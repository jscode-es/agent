# `tv-native` — Android TV / tvOS nativo

Mismas capas que su equivalente móvil ([app-android](app-android.md) o
[app-ios](app-ios.md)) — y por tanto las mismas categorías que
[web](web.md) — adaptadas a UI de 10 pies y foco por D-pad en vez de
touch. Para Android TV (Kotlin/Compose for TV):

```
src/main/java/<paquete>/
  feature/<feature>/
    ui/                    Composables optimizados para foco de D-pad.
    domain/
    data/
  core/
    ui/                    Theme y componentes focusables reutilizables.
    layout/                Layouts de pantalla compartidos.
    store/                 Estado compartido entre features.
    player/                Reproducción de vídeo y DRM.
    network/
  common/
```

Para tvOS (Swift), usa la misma estructura que [app-ios](app-ios.md)
añadiendo un módulo `Player/` junto a `Networking/` y `Persistence/`.

- El foco (`onFocusChanged`, D-pad) se gestiona en `core/ui/`, no repetido
  ad-hoc dentro de cada feature.
