import { Octokit } from '@octokit/rest';
import { resolveMode } from '../common/connection.js';
import { requireEnv } from '../common/env.js';
import { McpConnection } from '../common/mcpClient.js';
import type { McpConnectionConfig } from '../common/types.js';

export interface GithubAdapterConfig {
	/** Omitir para github.com; requerido para GitHub Enterprise Server. */
	baseUrl?: string;
	/** Nombre de la variable de entorno con el token de acceso. */
	token?: string;
	/** "owner/repo". */
	path: string;
	mcp?: McpConnectionConfig;
}

export interface PullRequestInput {
	branch: string;
	base: string;
	title: string;
	body?: string;
}

export interface GithubAdapter {
	openPullRequest(input: PullRequestInput): Promise<{ number: number; url: string }>;
	addLabels(issueNumber: number, labels: string[]): Promise<void>;
	comment(issueNumber: number, body: string): Promise<void>;
}

export function createGithubAdapter(config: GithubAdapterConfig): GithubAdapter {
	const mode = resolveMode(Boolean(config.token), config.mcp);
	const [owner, repo] = config.path.split('/');
	if (!owner || !repo) throw new Error(`"path" inválido, se esperaba "owner/repo": ${config.path}`);
	const octokit = mode === 'api' ? new Octokit({ auth: requireEnv(config.token!), baseUrl: config.baseUrl }) : undefined;
	const mcp = mode === 'mcp' ? new McpConnection(config.mcp!, 'github') : undefined;

	// Nombres de tool del servidor oficial github/github-mcp-server; sobreescribibles vía `mcp.toolNames`.
	async function callMcp(capability: string, defaultTool: string, args: Record<string, unknown>): Promise<unknown> {
		const name = mcp!.toolName(capability, defaultTool);
		return mcp!.callTool(name, { owner, repo, ...args });
	}

	return {
		async openPullRequest(input) {
			if (octokit) {
				const { data } = await octokit.pulls.create({
					owner,
					repo,
					head: input.branch,
					base: input.base,
					title: input.title,
					body: input.body,
				});
				return { number: data.number, url: data.html_url };
			}
			const result = (await callMcp('openPullRequest', 'create_pull_request', {
				head: input.branch,
				base: input.base,
				title: input.title,
				body: input.body,
			})) as { number: number; url: string };
			return result;
		},

		async addLabels(issueNumber, labels) {
			if (octokit) {
				await octokit.issues.addLabels({ owner, repo, issue_number: issueNumber, labels });
				return;
			}
			await callMcp('addLabels', 'add_issue_labels', { issue_number: issueNumber, labels });
		},

		async comment(issueNumber, body) {
			if (octokit) {
				await octokit.issues.createComment({ owner, repo, issue_number: issueNumber, body });
				return;
			}
			await callMcp('comment', 'add_issue_comment', { issue_number: issueNumber, body });
		},
	};
}
