# `app-ios` — Swift / SwiftUI nativo

Mismas categorías que [web](web.md), adaptadas a la convención de Xcode y
al patrón MVVM. No usa una carpeta `src/` — el equivalente es `Sources/`
(SPM) o el propio nombre del target. Trata `Sources/<Target>/` como el
`src/` de este documento.

```
Sources/<Target>/
  App/                    Entry point, App/Scene delegate, contenedor de DI (equivalente a `app/` de web).
  Features/<Feature>/
    View/                  Vistas SwiftUI de la feature (equivalente a `components/features/<feature>/`).
    ViewModel/             Lógica de presentación y hooks propios de la feature.
    Model/                 Entidades y tipos propios de la feature.
  CoreUI/                 Componentes de presentación puros y reutilizables (equivalente a `components/ui/`).
  Layouts/                Layouts de pantalla y de sección compartidos (equivalente a `components/layouts/`).
  Stores/                 Estado observable compartido entre features (equivalente a `stores/`).
  Environment/            EnvironmentObjects y contenedores de DI compartidos (equivalente a `providers/`).
  Localization/           Localizable.strings y formateo de fechas/números (equivalente a `i18n/`).
  Common/                 Extensiones y utilidades compartidas (equivalente a `utils/`).
  Networking/             Clientes API, DTOs, mapeo de errores (equivalente a `lib/`).
  Persistence/            Core Data / almacenamiento local.
  Theme/                  Colores, tipografía y tokens de diseño (equivalente a `themes/`).
  Resources/              Assets.xcassets y recursos estáticos.
```

- Patrón MVVM por feature: la `View` no llama directamente a `Networking/`
  ni a `Persistence/`, pasa siempre por su `ViewModel`.
- Un tipo entra en `CoreUI/` o `Common/` solo si no pertenece al dominio de
  ninguna feature concreta.
- `Stores/` es para estado compartido entre varias features (sesión,
  carrito, etc.); el estado local de una sola feature vive en su propio
  `ViewModel`.
