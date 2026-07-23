import { resolveMode } from '../common/connection.js';
import { requireEnv } from '../common/env.js';
import { McpConnection } from '../common/mcpClient.js';
import type { McpConnectionConfig } from '../common/types.js';

export interface JenkinsAuthConfig {
	/** Nombres de las variables de entorno (ver repos[].ci.auth en docs/config.md). */
	user: string;
	token: string;
}

export interface JenkinsAdapterConfig {
	baseUrl: string;
	auth?: JenkinsAuthConfig;
	mcp?: McpConnectionConfig;
	/** Ruta del job en Jenkins. Se asume pipeline multibranch: cada rama es un job hijo. */
	jobPath: string;
}

export type JenkinsBuildResult = 'success' | 'failure' | 'in_progress' | 'unknown';

export interface JenkinsBuildStatus {
	status: JenkinsBuildResult;
	url: string;
}

export interface JenkinsAdapter {
	/** Solo lectura: consulta el último build de una rama. Nunca dispara builds ni despliegues. */
	getBuildStatus(ref: string): Promise<JenkinsBuildStatus>;
}

const RESULT_STATUS: Record<string, JenkinsBuildResult> = {
	SUCCESS: 'success',
	FAILURE: 'failure',
	ABORTED: 'failure',
	UNSTABLE: 'failure',
};

export function createJenkinsAdapter(config: JenkinsAdapterConfig): JenkinsAdapter {
	const mode = resolveMode(Boolean(config.auth), config.mcp);
	const mcp = mode === 'mcp' ? new McpConnection(config.mcp!, 'jenkins') : undefined;

	return {
		async getBuildStatus(ref) {
			if (mode === 'api') {
				const user = requireEnv(config.auth!.user);
				const token = requireEnv(config.auth!.token);
				const basicAuth = Buffer.from(`${user}:${token}`).toString('base64');
				const url = `${config.baseUrl}/job/${config.jobPath}/job/${encodeURIComponent(ref)}/lastBuild/api/json`;
				const response = await fetch(url, { headers: { Authorization: `Basic ${basicAuth}` } });
				if (!response.ok) throw new Error(`Jenkins API ${response.status}: ${await response.text()}`);
				const data = (await response.json()) as { result: string | null; url: string };
				return { status: data.result ? (RESULT_STATUS[data.result] ?? 'unknown') : 'in_progress', url: data.url };
			}
			// No hay un servidor MCP oficial de Jenkins estandarizado; este nombre
			// asume un servidor MCP propio u otro que exponga esta capacidad.
			const name = mcp!.toolName('getBuildStatus', 'get_build_status');
			const result = await mcp!.callTool(name, { jobPath: config.jobPath, ref });
			return result as JenkinsBuildStatus;
		},
	};
}
