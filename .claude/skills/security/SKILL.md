---
name: security
description: Use before finishing any implementation in factory, and always when a task touches auth, user input, external calls, secrets, file uploads or data storage. Practical, project-specific security checklist that goes beyond generic OWASP awareness. Triggers: "input de usuario", "autenticación", "autorización", "endpoint nuevo", "subir archivo", "consulta a base de datos", "variable de entorno", "token", "CORS", "datos sensibles".
---

# Checklist de seguridad

Esta skill no repite el OWASP Top 10 en abstracto — es el checklist concreto
que `factory` recorre antes de dar por terminada cualquier tarea que toque
alguna de estas superficies.

## Checklist

- **Inputs**: valida/sanitiza siempre en el límite del sistema (handler de
  API, submit de formulario) — nunca confíes solo en validación de cliente.
  Queries siempre parametrizadas, nunca concatenación de strings hacia SQL/
  NoSQL. Escapa siempre la salida en plantillas/JSX (XSS).
- **AuthN/AuthZ**: cada endpoint o ruta nueva declara explícitamente quién
  puede llamarla — nunca confíes en que "nadie va a adivinar esta URL".
  Comprueba pertenencia/scope del recurso en cada acceso (no solo que
  exista, sino que el usuario actual pueda verlo/tocarlo).
- **Credenciales y secretos**: nunca en logs, nunca en mensajes de error
  devueltos al cliente, nunca en código o commits — solo vía variables de
  entorno (`requireEnv`, ver `CLAUDE.md`). Esto aplica también a lo que
  `factory` escriba en `agent/history/`: nunca copies un token ahí.
- **Dependencias nuevas**: si la tarea añade un paquete, comprueba primero
  que no duplica uno ya usado y vetado en el repo antes de tirar de uno
  nuevo — menos superficie, menos sorpresas.
- **Subida de archivos**: valida tipo y tamaño en servidor, nunca confíes
  solo en la extensión; almacena fuera del webroot o vía URL firmada si la
  plataforma lo soporta.
- **CORS y cabeceras**: nunca wildcard (`*`) en un endpoint que además envía
  credenciales/cookies.
- **Datos sensibles en reposo**: para campos PII o sensibles, comprueba si
  el proyecto ya tiene un patrón (cifrado, enmascarado) antes de inventar
  uno nuevo para esta tarea.

## Cuándo aplicarla

Como autorevisión dentro del gate de calidad de `factory`, antes de
entregar a `pr-publisher` — si el diff toca cualquiera de las superficies de
arriba y no cumple el checklist, corrígelo ahí mismo; no lo dejes como nota
para revisión humana salvo que el propio checklist requiera una decisión de
producto (p. ej. qué política de cifrado usar).
