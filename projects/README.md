# projects/

Una carpeta por proyecto. Cada una contiene un único archivo de configuración,
`project.yaml` — 100% autocontenido: su propia conexión a Jira (o cualquier otro tracker), su propio GitLab (o cualquier otro repositorio),
su propio Figma (o cualquier otra fuente de diseño) si aplica, y sus repos por plataforma. No hay configuración
compartida entre proyectos ni credenciales fuera de este archivo (las credenciales
en sí viven en variables de entorno, nunca en texto plano aquí).

- `_example/` es una plantilla comentada, no un proyecto real — `agent` la ignora
  al listar proyectos.
- Para inicia un proyecto: `/iniciar <nombre>` (ver `.claude/commands/`).
- Para iniciar todos los proyectos: `/iniciar todos` (ver `.claude/commands/`).
