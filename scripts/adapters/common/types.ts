export interface McpConnectionConfig {
	/** Comando para lanzar el servidor MCP por stdio (p. ej. "npx", "uvx"). Alternativa a `url`. */
	command?: string;
	args?: string[];
	env?: Record<string, string>;
	/** URL de un servidor MCP remoto (Streamable HTTP). Alternativa a `command`. */
	url?: string;
	/**
	 * Permite mapear el nombre lógico de una operación (p. ej. "openPullRequest")
	 * al nombre real de la tool expuesta por el servidor MCP concreto que se use,
	 * ya que varía entre implementaciones y versiones.
	 */
	toolNames?: Record<string, string>;
}

export type ConnectionMode = 'api' | 'mcp';
