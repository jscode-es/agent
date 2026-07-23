import { resolveMode } from '../common/connection.js';
import { requireEnv } from '../common/env.js';
import { McpConnection } from '../common/mcpClient.js';
import type { McpConnectionConfig } from '../common/types.js';

export interface SentryAdapterConfig {
	/** Omitir para Sentry SaaS (https://sentry.io); requerido para self-hosted. */
	baseUrl?: string;
	organizationSlug: string;
	projectSlug: string;
	/** Nombre de la variable de entorno con el token de acceso. */
	token?: string;
	mcp?: McpConnectionConfig;
}

export interface SentryIssue {
	id: string;
	title: string;
	level: string;
	count: number;
	permalink: string;
}

export interface SentryAdapter {
	listIssues(options: { minLevel: string; minEventCount: number }): Promise<SentryIssue[]>;
}

const LEVEL_SEVERITY: Record<string, number> = { debug: 0, info: 1, warning: 2, error: 3, fatal: 4 };

export function createSentryAdapter(config: SentryAdapterConfig): SentryAdapter {
	const mode = resolveMode(Boolean(config.token), config.mcp);
	const mcp = mode === 'mcp' ? new McpConnection(config.mcp!, 'sentry') : undefined;
	const baseUrl = config.baseUrl ?? 'https://sentry.io';

	return {
		async listIssues({ minLevel, minEventCount }) {
			if (mode === 'api') {
				const token = requireEnv(config.token!);
				const response = await fetch(
					`${baseUrl}/api/0/projects/${config.organizationSlug}/${config.projectSlug}/issues/?query=is:unresolved&statsPeriod=24h`,
					{ headers: { Authorization: `Bearer ${token}` } },
				);
				if (!response.ok) throw new Error(`Sentry API ${response.status}: ${await response.text()}`);
				const issues = (await response.json()) as Array<{
					id: string;
					title: string;
					level: string;
					count: string;
					permalink: string;
				}>;
				const minSeverity = LEVEL_SEVERITY[minLevel] ?? 0;
				return issues
					.filter((issue) => (LEVEL_SEVERITY[issue.level] ?? 0) >= minSeverity && Number(issue.count) >= minEventCount)
					.map((issue) => ({ id: issue.id, title: issue.title, level: issue.level, count: Number(issue.count), permalink: issue.permalink }));
			}
			// Nombres de tool del servidor oficial getsentry/sentry-mcp; sobreescribibles vía `mcp.toolNames`.
			const name = mcp!.toolName('listIssues', 'search_issues');
			const result = await mcp!.callTool(name, {
				organizationSlug: config.organizationSlug,
				projectSlug: config.projectSlug,
				query: `is:unresolved level:${minLevel}`,
			});
			return result as SentryIssue[];
		},
	};
}
