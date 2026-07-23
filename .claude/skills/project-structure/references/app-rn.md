# `app-rn` — React Native

Mismas categorías que [web](web.md), adaptadas a la navegación por
pantallas de React Native en vez de rutas de Next.js.

```
src/
  screens/
    <ScreenName>/           Pantalla (equivalente a `app/` + `components/page/` de web).
      index.tsx
      styles.ts
  navigation/               Stacks/tabs y tipado de rutas de navegación.
  components/
    ui/                     Componentes de presentación puros, sin lógica de negocio.
    layouts/                Layouts de pantalla y de sección, con lógica de negocio mínima.
    features/<feature>/     Componentes de feature, con lógica de negocio y hooks propios.
  hooks/                    Hooks compartidos entre features.
  stores/                   Stores de estado compartido (Zustand, Jotai, Redux, etc.).
  providers/                Providers de contexto compartidos (Theme, Auth, i18n, etc.).
  i18n/                     Internacionalización (traducciones, formateo de fechas/números).
  utils/                    Funciones utilitarias compartidas.
  services/                 Clientes API, storage local, notificaciones push (equivalente a `lib/` de web).
  themes/                   Temas de diseño (colores, tipografía, tokens, etc.).
  types/                    Tipos globales compartidos.
```

- Una pantalla (`screens/<ScreenName>/`) orquesta componentes y hooks; no
  contiene lógica de negocio directamente, la delega a
  `components/features/<feature>/`.
- Test colocados junto al archivo que cubren (`Component.test.tsx` junto a
  `Component.tsx`), no en un árbol `__tests__/` paralelo.
- Un componente entra en `components/ui/` solo si no conoce ninguna feature
  concreta; si depende del dominio de una feature, va dentro de
  `components/features/<feature>/`.
- Hay que usar los alias de importación definidos en `tsconfig.json`
  (`@component`, `@hook`, etc.), igual que en `web`.
- Assets (imágenes, fuentes) fuera de `src/`, en la carpeta que exija el
  bundler (`assets/` en la raíz), salvo que el repo ya los tenga dentro.
