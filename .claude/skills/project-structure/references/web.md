# `web` — Next.js (App Router)

```
src/
  app/                    Rutas (App Router). Cada carpeta = segmento de ruta.
    api/                  Route handlers (endpoints propios del front, BFF).
    (grupo)/              Route groups para layouts sin afectar la URL.
    [slug]/               Segmentos dinámicos de ruta.
  components/
    ui/                   Componentes de presentación puros, sin lógica de negocio.
    layouts/              Layouts de página y de sección, con lógica de negocio mínima.
    page/                 Componentes de página, con lógica de negocio mínima.
    features/<feature>/   Componentes de feature, con lógica de negocio y hooks propios.
  hooks/                  Hooks compartidos entre features.
  stores/                 Stores de estado compartido (Zustand, Jotai, Redux, etc.).
  providers/              Providers de contexto compartidos (Theme, Auth, i18n, etc.).
  i18n/                   Internacionalización (traducciones, formateo de fechas/números).
  utils/                  Funciones utilitarias compartidas.
  lib/                    Utilidades técnicas: fetcher, analytics, formateo, etc.
  themes/                 Temas de diseño (colores, tipografía, tokens, etc.).
  types/                  Tipos globales compartidos.
```

- Test colocados junto al archivo que cubren (`Component.test.tsx` junto a
  `Component.tsx`), no en un árbol `__tests__/` paralelo.
- Un componente entra en `components/ui/` solo si no conoce ninguna feature
  concreta; si depende del dominio de una feature, va dentro de
  `features/<feature>/` o `components/<feature>/`.
- Hay que usar los alias de importación definidos en `tsconfig.json` (`@component`, `@hook`, etc.) para evitar rutas relativas largas y frágiles. El nombre del alias tiene que estar en singular y coincidir con la carpeta que apunta (`@component` → `components/`, `@hook` → `hooks/`, etc.).
- Los endpoints propios del front (BFF) van en `app/api/` y no en un repo backend separado, salvo que sean endpoints de negocio compartidos con otros clientes (web, mobile, etc.).
