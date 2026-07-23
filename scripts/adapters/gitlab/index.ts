import { Gitlab } from '@gitbeaker/rest';
import { resolveMode } from '../common/connection.js';
import { requireEnv } from '../common/env.js';
import { McpConnection } from '../common/mcpClient.js';
import type { McpConnectionConfig } from '../common/types.js';

export interface GitlabAdapterConfig {
	baseUrl: string;
	/** Nombre de la variable de entorno con el token de acceso. */
	token?: string;
	/** "namespace/proyecto". */
	path: string;
	mcp?: McpConnectionConfig;
}

export interface MergeRequestInput {
	branch: string;
	base: string;
	title: string;
	body?: string;
}

export interface GitlabAdapter {
	openMergeRequest(input: MergeRequestInput): Promise<{ iid: number; url: string }>;
	addLabels(mrIid: number, labels: string[]): Promise<void>;
	comment(mrIid: number, body: string): Promise<void>;
}

export function createGitlabAdapter(config: GitlabAdapterConfig): GitlabAdapter {
	const mode = resolveMode(Boolean(config.token), config.mcp);
	const api = mode === 'api' ? new Gitlab({ host: config.baseUrl, token: requireEnv(config.token!) }) : undefined;
	const mcp = mode === 'mcp' ? new McpConnection(config.mcp!, 'gitlab') : undefined;

	// Nombres de tool alineados con la doc oficial de GitLab (docs.gitlab.com/user/model_context_protocol);
	// sobreescribibles vía `mcp.toolNames` para servidores comunitarios con otra convención.
	async function callMcp(capability: string, defaultTool: string, args: Record<string, unknown>): Promise<unknown> {
		const name = mcp!.toolName(capability, defaultTool);
		return mcp!.callTool(name, { project_path: config.path, ...args });
	}

	return {
		async openMergeRequest(input) {
			if (api) {
				const mr = await api.MergeRequests.create(config.path, input.branch, input.base, input.title, {
					description: input.body,
				});
				return { iid: mr.iid, url: mr.web_url as string };
			}
			const result = (await callMcp('openMergeRequest', 'create_merge_request', {
				source_branch: input.branch,
				target_branch: input.base,
				title: input.title,
				description: input.body,
			})) as { iid: number; url: string };
			return result;
		},

		async addLabels(mrIid, labels) {
			if (api) {
				await api.MergeRequests.edit(config.path, mrIid, { labels: labels.join(',') });
				return;
			}
			await callMcp('addLabels', 'update_merge_request', { merge_request_iid: mrIid, labels: labels.join(',') });
		},

		async comment(mrIid, body) {
			if (api) {
				await api.MergeRequestNotes.create(config.path, mrIid, body);
				return;
			}
			await callMcp('comment', 'create_merge_request_note', { merge_request_iid: mrIid, body });
		},
	};
}
