import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import type { Transport } from '@modelcontextprotocol/sdk/shared/transport.js';
import type { McpConnectionConfig } from './types.js';

/** Envoltorio fino sobre el SDK de MCP, común a todos los adapters en modo `mcp`. */
export class McpConnection {
	private readonly client: Client;
	private connected = false;

	constructor(
		private readonly config: McpConnectionConfig,
		clientName: string,
	) {
		this.client = new Client({ name: `agent-${clientName}`, version: '0.1.0' });
	}

	private buildTransport(): Transport {
		if (this.config.url) {
			return new StreamableHTTPClientTransport(new URL(this.config.url));
		}
		if (!this.config.command) {
			throw new Error('La configuración MCP requiere "command" (stdio) o "url" (http)');
		}
		return new StdioClientTransport({
			command: this.config.command,
			args: this.config.args ?? [],
			env: this.config.env,
		});
	}

	private async ensureConnected(): Promise<void> {
		if (this.connected) return;
		await this.client.connect(this.buildTransport());
		this.connected = true;
	}

	/** Resuelve el nombre lógico de una operación al nombre real de la tool (override vía `toolNames`). */
	toolName(capability: string, defaultToolName: string): string {
		return this.config.toolNames?.[capability] ?? defaultToolName;
	}

	async callTool(name: string, args: Record<string, unknown>): Promise<unknown> {
		await this.ensureConnected();
		const result = await this.client.callTool({ name, arguments: args });
		const blocks = (result.content ?? []) as Array<{ type: string; text?: string }>;
		const text = blocks
			.filter((block) => block.type === 'text' && block.text)
			.map((block) => block.text)
			.join('\n');
		// La mayoría de servidores MCP devuelven el resultado como JSON serializado en un bloque de texto.
		try {
			return JSON.parse(text);
		} catch {
			return text;
		}
	}

	async close(): Promise<void> {
		if (this.connected) {
			await this.client.close();
			this.connected = false;
		}
	}
}
