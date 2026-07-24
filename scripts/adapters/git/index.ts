import { simpleGit, type SimpleGit } from 'simple-git';
import { resolveMode } from '../common/connection.js';
import { requireEnv } from '../common/env.js';
import { McpConnection } from '../common/mcpClient.js';
import type { McpConnectionConfig } from '../common/types.js';

export interface GitRepositoryConfig {
	/** Plataforma del repositorio remoto — determina el usuario de autenticación por token. */
	type: 'github' | 'gitlab';
	baseUrl: string;
	/** Nombre de la variable de entorno con el token de acceso. Repos públicos pueden omitirlo. */
	token?: string;
	/** "owner/repo" o "namespace/proyecto". */
	path: string;
}

export interface GitAdapterConfig {
	/** Ruta local del repo (`repos[].local_path`). Modo "api" = ejecución directa del binario git. */
	localPath?: string;
	/**
	 * Config del repositorio remoto. Requerida para `clone()`; recomendada también
	 * para `sync()`, `push()` y `defaultBranch()` si el repo es privado, ya que esas
	 * operaciones también hablan con el remoto.
	 */
	repository?: GitRepositoryConfig;
	/** Fallback para entornos sin acceso directo al filesystem/binario git (p. ej. sandbox remoto). */
	mcp?: McpConnectionConfig;
}

export interface GitAdapter {
	/** Clona `repository` en `localPath` si todavía no existe ahí. */
	clone(): Promise<void>;
	/** Trae y aplica (fast-forward) los últimos cambios de la rama por defecto del remoto. */
	sync(): Promise<void>;
	/**
	 * Si el remoto no tiene todavía ninguna rama (repo recién creado), crea una
	 * rama `main` con un commit vacío y la sube — al ser la primera rama que
	 * existe, la plataforma (GitHub/GitLab) la asigna sola como rama por
	 * defecto, sin necesitar permisos de administración del repo. No hace
	 * nada si el remoto ya tiene alguna rama. Debe llamarse antes de crear la
	 * rama de la tarea, para que esta ya nazca con `main` como ancestro y se
	 * pueda abrir un PR/MR normal más adelante.
	 */
	initializeIfEmpty(): Promise<boolean>;
	/** Rama por defecto del remoto "origin" (p. ej. para usar como `base` de un PR/MR). */
	defaultBranch(): Promise<string>;
	checkoutBranch(name: string, options?: { create?: boolean }): Promise<void>;
	commitAll(message: string): Promise<void>;
	push(branch: string): Promise<void>;
	currentBranch(): Promise<string>;
	status(): Promise<string>;
}

function remoteUrl(repository: GitRepositoryConfig): string {
	const url = new URL(repository.baseUrl);
	url.pathname = `/${repository.path}.git`;
	return url.toString();
}

/**
 * Config `-c http.<host>/.extraheader=...` pasada por proceso a cada comando git,
 * nunca escrita en `.git/config` ni en la URL del remoto: ni `git remote -v` ni
 * `cat .git/config` la exponen después. El valor real del token solo existe en la
 * memoria de este proceso (resuelto vía `requireEnv`), igual que en el resto de
 * adapters — nunca en el JSON de argumentos que ve/escribe el subagente.
 */
function authConfig(repository: GitRepositoryConfig | undefined): string[] {
	if (!repository?.token) return [];
	const token = requireEnv(repository.token);
	const username = repository.type === 'gitlab' ? 'oauth2' : 'x-access-token';
	const basicAuth = Buffer.from(`${username}:${token}`).toString('base64');
	const host = new URL(repository.baseUrl).host;
	return [`http.https://${host}/.extraheader=AUTHORIZATION: basic ${basicAuth}`];
}

export function createGitAdapter(config: GitAdapterConfig): GitAdapter {
	const mode = resolveMode(Boolean(config.localPath), config.mcp);
	const localPath = config.localPath;
	const mcp = mode === 'mcp' ? new McpConnection(config.mcp!, 'git') : undefined;

	// Construido bajo demanda, nunca en la creación del adapter: antes de que
	// `clone()` termine, `localPath` todavía no existe en el filesystem, y
	// simple-git valida el `baseDir` al construirse.
	let cachedGit: SimpleGit | undefined;
	function git(): SimpleGit | undefined {
		if (mode !== 'api') return undefined;
		if (!cachedGit) cachedGit = simpleGit({ baseDir: localPath!, config: authConfig(config.repository) });
		return cachedGit;
	}

	// mcp-server-git es el servidor de referencia; sus nombres de tool son el default,
	// sobreescribibles vía `mcp.toolNames` para otras implementaciones.
	async function callMcp(capability: string, defaultTool: string, args: Record<string, unknown>): Promise<unknown> {
		const name = mcp!.toolName(capability, defaultTool);
		return mcp!.callTool(name, { repo_path: config.localPath, ...args });
	}

	async function resolveDefaultBranch(): Promise<string> {
		const repoGit = git();
		if (repoGit) {
			const raw = await repoGit.raw(['remote', 'show', 'origin']);
			const match = /HEAD branch:\s*(\S+)/.exec(raw);
			const branch = match?.[1];
			// Repo remoto sin ningún commit todavía: git reporta "(unknown)"
			// porque no hay HEAD que resolver. `main` es la convención actual
			// tanto de GitHub/GitLab como de `git init`.
			if (!branch || branch === '(unknown)') return 'main';
			return branch;
		}
		const result = await callMcp('defaultBranch', 'git_remote_show', {});
		return String(result);
	}

	return {
		async clone() {
			if (!config.repository) throw new Error('clone() requiere "repository" en la config del adapter git');
			if (mode === 'api') {
				// Instancia sin `baseDir` ligado a `localPath`: todavía no existe en el filesystem.
				await simpleGit({ config: authConfig(config.repository) }).clone(remoteUrl(config.repository), localPath!);
				return;
			}
			await callMcp('clone', 'git_clone', { repo_url: remoteUrl(config.repository) });
		},

		defaultBranch: resolveDefaultBranch,

		async initializeIfEmpty() {
			const repoGit = git();
			if (!repoGit) return false;
			const remoteHeads = await repoGit.raw(['ls-remote', '--heads', 'origin']);
			if (remoteHeads.trim() !== '') return false;

			// `symbolic-ref` funciona aunque no haya ningún commit todavía (rama
			// "por nacer"), a diferencia de `checkout -b`, que necesita un HEAD
			// válido del que partir.
			await repoGit.raw(['symbolic-ref', 'HEAD', 'refs/heads/main']);
			await repoGit.raw(['commit', '--allow-empty', '-m', 'chore: initialize empty repository']);
			await repoGit.push('origin', 'main', ['--set-upstream']);
			return true;
		},

		async sync() {
			const branch = await resolveDefaultBranch();
			const repoGit = git();
			if (repoGit) {
				try {
					await repoGit.fetch('origin', branch);
					await repoGit.checkout(branch);
					await repoGit.pull('origin', branch, ['--ff-only']);
				} catch (error) {
					// Si el remoto no tiene ninguna rama todavía (repo recién creado,
					// sin commits), no hay nada que sincronizar — no es un fallo real.
					const remoteHeads = await repoGit.raw(['ls-remote', '--heads', 'origin']);
					if (remoteHeads.trim() !== '') throw error;
				}
				return;
			}
			await callMcp('sync', 'git_pull', { branch });
		},

		async checkoutBranch(name, options) {
			const repoGit = git();
			if (repoGit) {
				if (options?.create) await repoGit.checkoutLocalBranch(name);
				else await repoGit.checkout(name);
				return;
			}
			await callMcp('checkoutBranch', 'git_create_branch', { branch_name: name });
		},

		async commitAll(message) {
			const repoGit = git();
			if (repoGit) {
				await repoGit.add('.');
				await repoGit.commit(message);
				return;
			}
			await callMcp('commit', 'git_commit', { message });
		},

		async push(branch) {
			const repoGit = git();
			if (repoGit) {
				await repoGit.push('origin', branch, ['--set-upstream']);
				return;
			}
			await callMcp('push', 'git_push', { branch });
		},

		async currentBranch() {
			const repoGit = git();
			if (repoGit) {
				const status = await repoGit.status();
				return status.current ?? '';
			}
			const result = await callMcp('currentBranch', 'git_status', {});
			return String(result);
		},

		async status() {
			const repoGit = git();
			if (repoGit) {
				const status = await repoGit.status();
				return status.files.map((file) => `${file.working_dir}${file.index} ${file.path}`).join('\n');
			}
			const result = await callMcp('status', 'git_status', {});
			return String(result);
		},
	};
}
