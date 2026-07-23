---
name: accessibility
description: Use before finishing any implementation in factory that touches markup, components, forms, navigation, or visual content in a frontend repo (web, app-*, tv-*, cms, desktop). Practical WCAG checklist scaled to the repo's configured conformance level (repos[].accessibility.level: A/AA/AAA). Triggers: "formulario", "componente nuevo", "navegación", "modal", "contraste", "lector de pantalla", "aria", "foco", "imagen", "vídeo", "tabla de datos".
---

# Checklist de accesibilidad (WCAG)

Esta skill no repite las WCAG completas — es el checklist práctico que
`factory` recorre en repos frontend antes de dar por terminada una tarea que
toca UI, escalado al nivel configurado en `repos[].accessibility.level`
(`A`, `AA` o `AAA`) de ese repo.

## Cuándo aplica

Solo si el repo afectado tiene `repos[].accessibility` configurado — pensada
para tags frontend (`web`, `app-rn`, `app-ios`, `app-android`, `tv-web`,
`tv-native`, `cms`, `desktop`). No aplica a `backend`/`common` salvo que la
tarea genere HTML/UI directamente (p. ej. plantillas de email).

## Checklist nivel A (mínimo, siempre que la skill aplica)

- **Semántica**: usa el elemento nativo correcto (`button`, `a`, `label`,
  encabezados en jerarquía) antes que un `div`/`span` con handlers — no
  reinventes semántica que el HTML ya da gratis.
- **Texto alternativo**: toda imagen con significado lleva `alt` descriptivo;
  las puramente decorativas, `alt=""` explícito, no lo omitas.
- **Teclado**: todo control interactivo nuevo es alcanzable y operable solo
  con teclado (`Tab`, `Enter`/`Espacio`), sin trampas de foco.
- **Formularios**: cada campo tiene `label` asociado (no solo `placeholder`);
  los errores de validación se anuncian de forma que un lector de pantalla
  los detecte, no solo con color.
- **Idioma**: el documento/vista declara su idioma (`lang`) cuando el repo
  lo controla.

## Checklist adicional nivel AA (objetivo por defecto en la mayoría de proyectos)

- **Contraste**: texto normal ≥ 4.5:1, texto grande (≥18pt o ≥14pt bold) ≥
  3:1 contra su fondo. Si el diseño de Figma (`designSource`) no lo cumple,
  señálalo en el plan — no lo "arregles" cambiando la marca sin que sea una
  decisión de producto.
- **Foco visible**: nunca quites el outline de foco sin sustituirlo por un
  estilo de foco igual o más visible.
- **Redimensionado**: el layout no se rompe ni pierde contenido a 200% de
  zoom de texto.
- **Nombre accesible en componentes custom**: cualquier componente
  interactivo no nativo (dropdown, modal, tabs) lleva los `aria-*` que
  comunican su rol/estado (`aria-expanded`, `aria-selected`, `role`) — no
  solo su apariencia visual.

## Checklist adicional nivel AAA (solo si el repo lo exige explícitamente)

- **Contraste reforzado**: texto normal ≥ 7:1, texto grande ≥ 4.5:1.
- **Sin dependencia exclusiva de color/forma** en ningún estado (éxito/error/
  activo) — siempre un segundo indicador (icono, texto, patrón).
- **Control de contenido en movimiento**: cualquier animación/auto-scroll de
  más de 5s tiene pausa/parada accesible.

## Cuándo aplicarla

Como autorevisión dentro del gate de calidad de `factory`, junto a `security`
y `performance` — antes de entregar a `pr-publisher`, no como fase aparte. Si
el diff viola algo del nivel configurado, corrígelo ahí mismo; solo lo dejas
como nota para revisión humana si requiere una decisión de producto (p. ej.
cambiar una paleta de marca para cumplir contraste).
