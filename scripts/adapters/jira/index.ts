import { resolveMode } from '../common/connection.js';
import { requireEnv } from '../common/env.js';
import { McpConnection } from '../common/mcpClient.js';
import type { McpConnectionConfig } from '../common/types.js';

export interface JiraAuthConfig {
	/** Nombres de las variables de entorno (ver tracker.auth en docs/config.md). */
	email: string;
	token: string;
}

export interface JiraAdapterConfig {
	baseUrl: string;
	auth?: JiraAuthConfig;
	mcp?: McpConnectionConfig;
}

export interface JiraAssignee {
	accountId: string;
	displayName: string;
	/** Puede faltar si la configuración de privacidad del sitio Jira la oculta. */
	emailAddress?: string;
}

export interface JiraIssue {
	key: string;
	summary: string;
	status: string;
	labels: string[];
	assignee: JiraAssignee | null;
}

export interface JiraAttachmentInput {
	filename: string;
	data: Buffer | Uint8Array;
	contentType?: string;
}

export interface JiraAttachment {
	id: string;
	filename: string;
	content: string;
	size: number;
	mimeType: string;
}

export interface JiraCreateIssueInput {
	projectKey: string;
	summary: string;
	/** Tipo de issue en el esquema del proyecto (p. ej. `Bug`, `Task`). */
	issueType: string;
	description?: string;
	labels?: string[];
}

export interface JiraAdapter {
	queryIssues(jql: string): Promise<JiraIssue[]>;
	createIssue(input: JiraCreateIssueInput): Promise<{ key: string }>;
	transitionIssue(key: string, transitionName: string): Promise<void>;
	addComment(key: string, body: string): Promise<void>;
	setLabels(key: string, labels: string[]): Promise<void>;
	/** Sube evidencia gráfica (capturas, diffs visuales) como adjunto del issue. */
	addAttachment(key: string, file: JiraAttachmentInput): Promise<JiraAttachment[]>;
}

export function createJiraAdapter(config: JiraAdapterConfig): JiraAdapter {
	const mode = resolveMode(Boolean(config.auth), config.mcp);
	const mcp = mode === 'mcp' ? new McpConnection(config.mcp!, 'jira') : undefined;

	async function apiFetch(path: string, init?: RequestInit): Promise<unknown> {
		const email = requireEnv(config.auth!.email);
		const token = requireEnv(config.auth!.token);
		const basicAuth = Buffer.from(`${email}:${token}`).toString('base64');
		const response = await fetch(`${config.baseUrl}${path}`, {
			...init,
			headers: { ...init?.headers, Authorization: `Basic ${basicAuth}`, 'Content-Type': 'application/json' },
		});
		if (!response.ok) throw new Error(`Jira API ${response.status}: ${await response.text()}`);
		return response.status === 204 ? undefined : response.json();
	}

	// Nombres de tool del Atlassian Rovo MCP Server oficial; sobreescribibles vía `mcp.toolNames`.
	async function callMcp(capability: string, defaultTool: string, args: Record<string, unknown>): Promise<unknown> {
		const name = mcp!.toolName(capability, defaultTool);
		return mcp!.callTool(name, args);
	}

	return {
		async queryIssues(jql) {
			if (mode === 'api') {
				const data = (await apiFetch('/rest/api/3/search/jql', {
					method: 'POST',
					body: JSON.stringify({ jql, fields: ['summary', 'status', 'labels', 'assignee'] }),
				})) as {
					issues: Array<{
						key: string;
						fields: {
							summary: string;
							status: { name: string };
							labels: string[];
							assignee: { accountId: string; displayName: string; emailAddress?: string } | null;
						};
					}>;
				};
				return data.issues.map((issue) => ({
					key: issue.key,
					summary: issue.fields.summary,
					status: issue.fields.status.name,
					labels: issue.fields.labels,
					assignee: issue.fields.assignee
						? {
								accountId: issue.fields.assignee.accountId,
								displayName: issue.fields.assignee.displayName,
								emailAddress: issue.fields.assignee.emailAddress,
							}
						: null,
				}));
			}
			const result = await callMcp('queryIssues', 'searchJiraIssuesUsingJql', { jql });
			return result as JiraIssue[];
		},

		async createIssue(input) {
			if (mode === 'api') {
				const fields: Record<string, unknown> = {
					project: { key: input.projectKey },
					summary: input.summary,
					issuetype: { name: input.issueType },
				};
				if (input.description) {
					fields.description = {
						type: 'doc',
						version: 1,
						content: [{ type: 'paragraph', content: [{ type: 'text', text: input.description }] }],
					};
				}
				if (input.labels) fields.labels = input.labels;
				const data = (await apiFetch('/rest/api/3/issue', {
					method: 'POST',
					body: JSON.stringify({ fields }),
				})) as { key: string };
				return { key: data.key };
			}
			const result = await callMcp('createIssue', 'createJiraIssue', {
				projectKey: input.projectKey,
				summary: input.summary,
				issueType: input.issueType,
				description: input.description,
				labels: input.labels,
			});
			return result as { key: string };
		},

		async transitionIssue(key, transitionName) {
			if (mode === 'api') {
				const transitions = (await apiFetch(`/rest/api/3/issue/${key}/transitions`)) as {
					transitions: Array<{ id: string; name: string }>;
				};
				const transition = transitions.transitions.find((candidate) => candidate.name === transitionName);
				if (!transition) throw new Error(`Transición "${transitionName}" no disponible para ${key}`);
				await apiFetch(`/rest/api/3/issue/${key}/transitions`, {
					method: 'POST',
					body: JSON.stringify({ transition: { id: transition.id } }),
				});
				return;
			}
			await callMcp('transitionIssue', 'transitionJiraIssue', { issueIdOrKey: key, transition: transitionName });
		},

		async addComment(key, body) {
			if (mode === 'api') {
				await apiFetch(`/rest/api/3/issue/${key}/comment`, {
					method: 'POST',
					body: JSON.stringify({
						body: { type: 'doc', version: 1, content: [{ type: 'paragraph', content: [{ type: 'text', text: body }] }] },
					}),
				});
				return;
			}
			await callMcp('addComment', 'addCommentToJiraIssue', { issueIdOrKey: key, commentBody: body });
		},

		async setLabels(key, labels) {
			if (mode === 'api') {
				await apiFetch(`/rest/api/3/issue/${key}`, {
					method: 'PUT',
					body: JSON.stringify({ fields: { labels } }),
				});
				return;
			}
			await callMcp('setLabels', 'editJiraIssue', { issueIdOrKey: key, fields: { labels } });
		},

		// Sube el adjunto al issue (visible en el panel "Attachments"). No se
		// embebe inline en el cuerpo ADF del comentario: requiere resolver un
		// "media id" no documentado a partir del id de adjunto (redirect de
		// /attachment/content/{id}), demasiado fragil para el valor que aporta.
		async addAttachment(key, file) {
			if (mode === 'api') {
				const email = requireEnv(config.auth!.email);
				const token = requireEnv(config.auth!.token);
				const basicAuth = Buffer.from(`${email}:${token}`).toString('base64');
				const form = new FormData();
				form.append('file', new Blob([file.data], { type: file.contentType ?? 'application/octet-stream' }), file.filename);
				const response = await fetch(`${config.baseUrl}/rest/api/3/issue/${key}/attachments`, {
					method: 'POST',
					headers: { Authorization: `Basic ${basicAuth}`, 'X-Atlassian-Token': 'no-check' },
					body: form,
				});
				if (!response.ok) throw new Error(`Jira API ${response.status}: ${await response.text()}`);
				return (await response.json()) as JiraAttachment[];
			}
			// El Atlassian Rovo MCP Server oficial no expone hoy una tool de adjuntos;
			// este nombre asume un servidor MCP propio u otro que sí la soporte.
			const result = await callMcp('addAttachment', 'addAttachmentToJiraIssue', {
				issueIdOrKey: key,
				filename: file.filename,
			});
			return result as JiraAttachment[];
		},
	};
}
