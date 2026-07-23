# AGENTS.md — agent

Instrucciones agnósticas de herramienta para cualquier agente de IA (Claude Code u
otro) que modifique este repositorio. Para las reglas operativas de qué puede hacer
un agente _usando_ `agent` sobre un repo de producto, ver `CLAUDE.md`

La implementación concreta de ese flujo vive en `.claude/agents/` (subagentes
por fase) y `.claude/commands/` (comandos que los orquestan, p. ej. `/iniciar`).
