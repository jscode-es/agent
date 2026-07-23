import { Ollama } from 'ollama';

export interface OllamaAdapterConfig {
	/** Por defecto http://127.0.0.1:11434. */
	baseUrl?: string;
	model: string;
}

export type OllamaMessage = { role: 'system' | 'user' | 'assistant'; content: string };

export interface OllamaAdapter {
	generate(prompt: string): Promise<string>;
	chat(messages: OllamaMessage[]): Promise<string>;
}

// Ollama expone siempre una API REST local sin autenticación: no aplica un
// fallback MCP (delegaría al mismo endpoint que ya se llama directamente).
export function createOllamaAdapter(config: OllamaAdapterConfig): OllamaAdapter {
	const client = new Ollama({ host: config.baseUrl });

	return {
		async generate(prompt) {
			const response = await client.generate({ model: config.model, prompt, stream: false });
			return response.response;
		},

		async chat(messages) {
			const response = await client.chat({ model: config.model, messages, stream: false });
			return response.message.content;
		},
	};
}
