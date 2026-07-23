# `tv-web` — Web app para Smart TV (Tizen / webOS / HTML5)

Mismas categorías que [web](web.md), adaptadas a una SPA sin SSR,
optimizada para navegación por mando a distancia y recursos limitados del
dispositivo.

```
src/
  screens/                Pantallas de foco (equivalente a `app/` de web).
  components/
    ui/                   Componentes de presentación puros, sin lógica de negocio.
    focusable/            Componentes interactivos con manejo explícito de foco por D-pad.
    layouts/              Layouts de pantalla y de sección, con lógica de negocio mínima.
    features/<feature>/   Componentes de feature, con lógica de negocio y hooks propios.
  navigation/             Gestión de rutas y de foco entre pantallas.
  hooks/                  Hooks compartidos entre features.
  stores/                 Stores de estado compartido.
  providers/              Providers de contexto compartidos (Theme, Auth, i18n, etc.).
  i18n/                   Internacionalización (traducciones, formateo de fechas/números).
  utils/                  Funciones utilitarias compartidas.
  services/               Cliente API, integración de reproductor/DRM (equivalente a `lib/` de web).
  platform/               Shims específicos de la plataforma (Tizen, webOS, Vidaa...).
  themes/                 Temas de diseño (colores, tipografía, tokens, etc.).
  types/                  Tipos globales compartidos.
```

- Cualquier componente interactivo va en `components/focusable/`, no en
  `components/ui/`, aunque visualmente sea igual que su equivalente `web` —
  el manejo de foco por mando es la diferencia funcional relevante.
- El código específico de una plataforma concreta (Tizen vs. webOS) se
  aísla en `platform/<plataforma>/`, nunca disperso dentro de `services/` o
  `screens/`.
