---
name: architecture
description: Use before implementing a new feature or refactoring existing code in a repo managed by agent — this project's practical take on SOLID/coupling/abstraction, so factory's output reads as if the same disciplined engineer always wrote it, regardless of which task or run produced it. Triggers: "cómo estructuro esta clase/módulo", "¿hace falta una interfaz aquí?", "refactor", "principios SOLID", "acoplamiento", "responsabilidad única", "abstracción".
---

# Principios de diseño de código

Esta skill no repite la teoría de SOLID — es la interpretación práctica que
`factory` aplica al escribir o tocar código en cualquier repo gestionado,
sea cual sea su `tag`.

## Checklist

- **Responsabilidad única**: si para describir qué hace una función/clase/
  módulo necesitas un "y", probablemente son dos responsabilidades — sepáralas.
- **Dirección de dependencias**: sigue la que ya define
  `project-structure/references/<tag>.md` para ese repo (p. ej.
  `routes → controllers → services → repositories` en `backend`). Esta skill
  no inventa una dirección nueva, la exige donde ya está definida.
- **Abstracciones solo en costuras reales**: crea una interfaz/abstracción
  únicamente donde ya hay más de una implementación, o donde los criterios
  de aceptación de la tarea piden que algo sea sustituible (p. ej. un
  proveedor de pago mockeable en tests). Nunca la crees especulativamente
  "por si en el futuro hace falta" — eso es sobre-ingeniería, no diseño.
- **Abierto/cerrado, con medida**: prefiere componer sobre un camino ya
  probado antes que modificarlo; pero no montes un sistema de plugins que
  nadie ha pedido para una necesidad que hoy tiene un único caso.
- **Sustitución e interfaces coherentes**: si una interfaz obliga a una
  implementación a lanzar "no implementado" en alguno de sus métodos, la
  interfaz está mal cortada — divídela.
- **Inversión de dependencias con propósito**: depende de una abstracción
  solo cuando hay una necesidad real de sustituir esa pieza (doble de test,
  proveedor alternativo) — no envuelvas cada colaborador en una interfaz por
  costumbre.
- **La testabilidad es la señal**: si una unidad de código es difícil de
  testear de forma aislada, es una señal de acoplamiento excesivo — resuélvelo
  con el diseño, no lo compenses con menos tests.

## Cuándo aplicarla

Al implementar el plan de `planner` en `factory` (paso "Implementa el plan
publicado..."), y de nuevo como autorevisión antes del gate de calidad: si el
diff que vas a entregar viola algo de esta lista de forma evidente, corrígelo
antes de pasar a `pr-publisher`, no lo dejes para una revisión futura.
