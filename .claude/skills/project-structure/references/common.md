# `common` — Librería/paquete compartido

```
src/
  index.ts                Barrel: único punto de exports públicos del paquete.
  types/                  Tipos compartidos entre proyectos.
  utils/                  Funciones puras compartidas.
  constants/
  design-tokens/          Colores, spacing, tipografía compartidos (si aplica).
```

- Nada fuera de `index.ts` se importa directamente desde otro repo —
  cualquier cosa que deba ser pública se re-exporta explícitamente ahí.
- Este paquete no depende de ningún otro repo del proyecto (`web`, `backend`,
  etc.); la dependencia va siempre en el sentido contrario.
