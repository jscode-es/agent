import { createAssistantAdapter } from '../adapters/assistant/index.js';
import { createGitAdapter } from '../adapters/git/index.js';
import { createGithubAdapter } from '../adapters/github/index.js';
import { createGitlabAdapter } from '../adapters/gitlab/index.js';
import { createJenkinsAdapter } from '../adapters/jenkins/index.js';
import { createJiraAdapter } from '../adapters/jira/index.js';
import { createSentryAdapter } from '../adapters/sentry/index.js';

/**
 * Dispatcher fino sobre los adapters ya implementados en scripts/adapters/.
 * No conoce project.yaml ni el dominio del flujo: quien lo invoca (un
 * subagente de Claude Code, o en el futuro el orquestador headless de
 * scripts/cli) arma `config` a partir de la sección correspondiente del
 * project.yaml y pasa la operación a ejecutar.
 *
 * Uso: npx tsx scripts/cli/run.ts <adapter> <operation> '<json-args>'
 * `<json-args>` es un objeto `{ config, args }`, donde `args` es la lista de
 * argumentos posicionales del método a invocar en el adapter.
 */

const factories = {
	assistant: createAssistantAdapter,
	git: createGitAdapter,
	github: createGithubAdapter,
	gitlab: createGitlabAdapter,
	jenkins: createJenkinsAdapter,
	jira: createJiraAdapter,
	sentry: createSentryAdapter,
} as const;

type AdapterName = keyof typeof factories;

function isAdapterName(value: string): value is AdapterName {
	return value in factories;
}

async function main(): Promise<void> {
	const [, , adapterName, operation, jsonArgs] = process.argv;
	if (!adapterName || !operation) {
		throw new Error("Uso: run.ts <adapter> <operation> '<json-args>'");
	}
	if (!isAdapterName(adapterName)) {
		throw new Error(`Adapter desconocido "${adapterName}". Válidos: ${Object.keys(factories).join(', ')}`);
	}

	const payload = jsonArgs ? (JSON.parse(jsonArgs) as { config?: unknown; args?: unknown[] }) : {};
	const adapter = factories[adapterName](payload.config as never) as unknown as Record<string, unknown>;

	const method = adapter[operation];
	if (typeof method !== 'function') {
		throw new Error(`Operación desconocida "${operation}" para el adapter "${adapterName}"`);
	}

	const result: unknown = await method.apply(adapter, payload.args ?? []);
	process.stdout.write(`${JSON.stringify(result ?? null)}\n`);
}

main().catch((error: unknown) => {
	const message = error instanceof Error ? error.message : String(error);
	process.stderr.write(`${JSON.stringify({ error: message })}\n`);
	process.exitCode = 1;
});
