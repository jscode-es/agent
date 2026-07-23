import { simpleGit, type SimpleGit } from 'simple-git';
import { resolveMode } from '../common/connection.js';
import { McpConnection } from '../common/mcpClient.js';
import type { McpConnectionConfig } from '../common/types.js';

export interface GitAdapterConfig {
	/** Ruta local del repo (`repos[].local_path`). Modo "api" = ejecución directa del binario git. */
	localPath?: string;
	/** Fallback para entornos sin acceso directo al filesystem/binario git (p. ej. sandbox remoto). */
	mcp?: McpConnectionConfig;
}

export interface GitAdapter {
	clone(remoteUrl: string): Promise<void>;
	checkoutBranch(name: string, options?: { create?: boolean }): Promise<void>;
	commitAll(message: string): Promise<void>;
	push(branch: string): Promise<void>;
	currentBranch(): Promise<string>;
	status(): Promise<string>;
}

export function createGitAdapter(config: GitAdapterConfig): GitAdapter {
	const mode = resolveMode(Boolean(config.localPath), config.mcp);
	const localPath = config.localPath;
	const git: SimpleGit | undefined = mode === 'api' ? simpleGit(localPath!) : undefined;
	const mcp = mode === 'mcp' ? new McpConnection(config.mcp!, 'git') : undefined;

	// mcp-server-git es el servidor de referencia; sus nombres de tool son el default,
	// sobreescribibles vía `mcp.toolNames` para otras implementaciones.
	async function callMcp(capability: string, defaultTool: string, args: Record<string, unknown>): Promise<unknown> {
		const name = mcp!.toolName(capability, defaultTool);
		return mcp!.callTool(name, { repo_path: config.localPath, ...args });
	}

	return {
		async clone(remoteUrl) {
			if (git) {
				await git.clone(remoteUrl, localPath!);
				return;
			}
			await callMcp('clone', 'git_clone', { repo_url: remoteUrl });
		},

		async checkoutBranch(name, options) {
			if (git) {
				if (options?.create) await git.checkoutLocalBranch(name);
				else await git.checkout(name);
				return;
			}
			await callMcp('checkoutBranch', 'git_create_branch', { branch_name: name });
		},

		async commitAll(message) {
			if (git) {
				await git.add('.');
				await git.commit(message);
				return;
			}
			await callMcp('commit', 'git_commit', { message });
		},

		async push(branch) {
			if (git) {
				await git.push('origin', branch, ['--set-upstream']);
				return;
			}
			await callMcp('push', 'git_push', { branch });
		},

		async currentBranch() {
			if (git) {
				const status = await git.status();
				return status.current ?? '';
			}
			const result = await callMcp('currentBranch', 'git_status', {});
			return String(result);
		},

		async status() {
			if (git) {
				const status = await git.status();
				return status.files.map((file) => `${file.working_dir}${file.index} ${file.path}`).join('\n');
			}
			const result = await callMcp('status', 'git_status', {});
			return String(result);
		},
	};
}
