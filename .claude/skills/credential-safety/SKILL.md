---
name: credential-safety
description: Use before running any Bash/PowerShell command that touches credentials, tokens, .env, o configuración de git remoto — checklist práctico para comprobar/usar secretos sin volcar nunca su valor al transcript. Triggers: "variable de entorno", "token", "printenv", "git remote", "git push", ".env", "credencial", "autenticar", "API key", "secret".
---

# Checklist de seguridad de credenciales

Esta skill existe porque ya ocurrió de verdad en este proyecto: una
credencial real de GitHub quedó expuesta en un transcript al correr
`git remote -v` sobre un remoto con el token embebido en la URL. Hay un hook
(`PreToolUse` sobre `Bash`, `.claude/hooks/guard-env-leak.mjs`) que bloquea
los patrones más comunes como red de seguridad — pero es un backstop
imperfecto (regex, no entiende intención), no el plan principal. Este
checklist es el plan principal.

## Checklist

- **Comprobar que una variable existe, sin imprimir su valor**: usa
  `[ -n "$VAR" ] && echo definida || echo falta` (bash) o
  `if ($env:VAR) { "definida" } else { "falta" }` (PowerShell). Nunca
  `printenv <VAR>`, `echo $VAR`/`echo "${VAR}"`, ni `env` a secas (vuelca
  todas).
- **Cargar `.env` para un comando** (no persiste entre llamadas de Bash en
  este entorno): combina la carga y el comando en la misma llamada —
  `set -a && source .env && set +a && <comando>` — nunca lo hagas en dos
  pasos separados asumiendo que sobrevive a la siguiente llamada. Nunca
  `cat .env` para ver qué hay dentro — para saber qué variables existen, usa
  `.env.example` (plantilla sin valores reales).
- **Nunca resuelvas tú el valor real**: los adapters (`scripts/adapters/`)
  reciben el *nombre* de la variable de entorno en la config JSON
  (`{"token": "MIATTV_API_GITHUB_TOKEN"}`) y la resuelven internamente vía
  `requireEnv` (`scripts/adapters/common/env.ts`). El valor real nunca debe
  aparecer en el JSON de argumentos que tú escribes, ni en ningún comando que
  tú construyas.
- **Autenticación git**: nunca embebas un token en la URL del remoto
  (`https://<token>@host/...`) — queda persistido en texto plano en
  `.git/config` y cualquier `git remote -v` posterior lo vuelve a exponer
  (esto es justo lo que pasó). El adapter `git`
  (`scripts/adapters/git/index.ts`) ya autentica vía `http.extraheader`
  pasado por proceso, nunca escrito a disco — pásale siempre `repository`
  en la config (con el *nombre* de la variable en `token`) y deja que él
  resuelva la autenticación.
- **Nunca inspecciones config con credenciales potencialmente embebidas**:
  evita `git remote -v`/`git remote show`/`git config -l`/
  `git config --get remote.*`/`cat .git/config`. Si de verdad necesitas
  depurar el remoto, pide confirmación al humano en vez de volcarlo tú
  mismo.
- **Si tienes que decidir entre parar y arriesgarte a imprimir algo dudoso,
  para.** Reportar "no puedo verificar esto sin riesgo de exponer una
  credencial" es una salida válida — mejor que un job well done con un
  secreto filtrado.

## Límites conocidos del hook

`guard-env-leak.mjs` detecta nombres de variable que contienen
`TOKEN`/`SECRET`/`KEY`/`PASSWORD`/`PASS`/`CREDENTIAL`/`API` — no cubre
`EMAIL` ni nombres de variable no convencionales, y solo mira el *texto* del
comando (no lo que un pipeline complejo pueda hacer en varios pasos). No
asumas que "el hook no lo bloqueó" significa "es seguro" — el checklist de
arriba manda.

## Cuándo aplicarla

Antes de cualquier comando Bash/PowerShell que toque `.env`, variables de
entorno, tokens, o configuración de git remoto — y siempre que escribas
código nuevo en `scripts/adapters/` que maneje credenciales.
