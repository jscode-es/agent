# `desktop` — Electron / TypeScript

Electron separa un proceso `main` (Node.js, acceso al SO) de uno o varios
procesos `renderer` (la UI). Solo `renderer/` sigue las categorías de
[web](web.md); `main/` y `preload/` tienen estructura propia por ser
código de proceso Node con acceso al sistema.

```
src/
  main/                   Proceso principal: ciclo de vida de la app, ventanas, menús.
    windows/               Creación y configuración de BrowserWindows.
    ipc/                   Handlers de IPC expuestos al renderer (`ipcMain.handle`).
  preload/                Scripts de preload: puente `contextBridge` entre main y renderer, sin lógica de negocio.
  renderer/               Interfaz de usuario (equivalente a `src/` de web).
    app/                    Rutas/vistas de la app.
    components/
      ui/                   Componentes de presentación puros, sin lógica de negocio.
      layouts/              Layouts de página y de sección, con lógica de negocio mínima.
      features/<feature>/   Componentes de feature, con lógica de negocio y hooks propios.
    hooks/                  Hooks compartidos entre features.
    stores/                 Stores de estado compartido (Zustand, Jotai, Redux, etc.).
    providers/              Providers de contexto compartidos (Theme, i18n, etc.).
    i18n/                   Internacionalización.
    utils/                  Funciones utilitarias compartidas.
    lib/                    Cliente tipado para invocar IPC (`window.api.*`) y otras utilidades técnicas.
    themes/                 Temas de diseño (colores, tipografía, tokens, etc.).
    types/                  Tipos globales del renderer.
  shared/                 Tipos y constantes compartidos entre main, preload y renderer (p. ej. contrato de canales IPC).
```

- `main/` y `renderer/` nunca se importan entre sí directamente; todo lo
  que cruza el proceso pasa por `preload/` (expuesto vía `contextBridge`)
  y está tipado en `shared/`.
- `preload/` no contiene lógica de negocio, solo expone en el `window` las
  funciones IPC concretas que el renderer necesita (nunca `ipcRenderer`
  completo — superficie mínima por seguridad, `nodeIntegration` desactivado).
- Los nombres de canal IPC se definen una sola vez en `shared/`, nunca como
  strings sueltos repetidos en `main/` y `renderer/`.
- `renderer/` sigue el resto de convenciones de [web](web.md): tests junto
  al archivo, `components/ui/` solo sin conocimiento de feature, alias de
  import en `tsconfig.json`.
