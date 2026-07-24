#!/usr/bin/env node
// PreToolUse hook sobre Bash: bloquea comandos que volcarían el valor de una
// variable de entorno / credencial al transcript. Complementa (no sustituye)
// el criterio de los agentes — ver skill `credential-safety`.

import { readFileSync } from 'node:fs';

const raw = readFileSync(0, 'utf8');
let input;
try {
	input = JSON.parse(raw);
} catch {
	process.exit(0);
}

const command = input?.tool_input?.command;
if (typeof command !== 'string' || command.length === 0) process.exit(0);

const rules = [
	{
		name: 'printenv',
		test: /\bprintenv\b/,
		reason:
			'printenv imprime el VALOR de la variable, no solo si existe. Usa `[ -n "$VAR" ] && echo definida || echo falta` para comprobar presencia sin exponer el valor.',
	},
	{
		name: 'env-dump',
		test: /(^|[;&|(]\s*)env(\s*\||\s*$)/,
		reason:
			'`env` sin argumentos vuelca TODAS las variables de entorno, incluidas credenciales. Si necesitas comprobar una variable concreta, usa `[ -n "$VAR" ]`.',
	},
	{
		name: 'echo-secret',
		test: /\b(echo|printf|print|write-output|write-host)\b[^\n]*[$%]\{?(env:)?[A-Za-z_][A-Za-z0-9_]*(TOKEN|SECRET|KEY|PASSWORD|PASS|CREDENTIAL|API)[A-Za-z0-9_]*\}?/i,
		reason:
			'Este comando parece imprimir el valor de una variable con nombre de credencial (TOKEN/SECRET/KEY/PASSWORD/API). Las credenciales solo se resuelven dentro de los adapters (requireEnv), nunca en un comando que las imprima.',
	},
	{
		name: 'cat-env',
		test: /\b(cat|head|tail|less|more|type|get-content)\b[^\n]*(^|[^.\w])\.env\b(?!\.example)/i,
		reason:
			'Esto imprimiría el contenido de `.env` (credenciales en texto plano) al transcript. Si necesitas saber qué variables existen, mira `.env.example` (plantilla sin valores reales) o comprueba presencia con `[ -n "$VAR" ]`.',
	},
	{
		name: 'git-remote-inspect',
		test: /\bgit\s+(-C\s+\S+\s+)?remote\s+(-v|show|get-url)/,
		reason:
			'Esto puede exponer credenciales embebidas en la URL del remoto (ya ocurrió una vez en este proyecto). Los adapters de git resuelven la autenticación internamente (http.extraheader) sin que ningún comando necesite inspeccionar la URL del remoto.',
	},
	{
		name: 'git-config-dump',
		test: /\bgit\s+(-C\s+\S+\s+)?config\s+(-l\b|--list\b|--get\s+remote)/,
		reason: 'Esto puede exponer configuración con credenciales embebidas. Evítalo — los adapters ya resuelven la autenticación internamente.',
	},
	{
		name: 'cat-git-config',
		test: /\b(cat|head|tail|less|more|type|get-content)\b[^\n]*\.git[\/\\]config\b/i,
		reason: 'Esto imprimiría `.git/config`, que puede contener configuración sensible. Evítalo.',
	},
];

for (const rule of rules) {
	if (rule.test.test(command)) {
		process.stdout.write(
			JSON.stringify({
				hookSpecificOutput: {
					hookEventName: 'PreToolUse',
					permissionDecision: 'deny',
					permissionDecisionReason: `[guard-env-leak:${rule.name}] ${rule.reason}`,
				},
				systemMessage: `Bloqueado por guard-env-leak (${rule.name}): riesgo de exponer una credencial en el transcript.`,
			}),
		);
		process.exit(0);
	}
}

process.exit(0);
