import { requireEnv } from '../common/env.js';
import { createOllamaAdapter, type OllamaMessage } from '../ollama/index.js';

/**
 * A diferencia del resto de adapters (uno por proyecto, credenciales por
 * proyecto), este es un proceso propio del core de `agent`: no se declara en
 * ningún `project.yaml`, sus variables de entorno son globales a la
 * instalación (ver `.env.example`).
 */
export interface AssistantAdapterConfig {
	/** Ollama local/accesible, si lo hay. Se intenta primero por ser gratuito. */
	ollama?: {
		/** Nombre de la variable de entorno con la URL base (opcional, por defecto http://127.0.0.1:11434). */
		baseUrlEnvVar?: string;
		model: string;
	};
	/** Fallback cuando Ollama no está configurado o no responde: modelo pequeño de Claude vía API directa. */
	claudeFallback: {
		/** Nombre de la variable de entorno con la API key de Anthropic. */
		apiKeyEnvVar: string;
		model: string;
	};
}

export type AssistantMessage = OllamaMessage;

export interface AssistantAdapter {
	/** Solo para tareas básicas y baratas (redactar un comentario, clasificar/enrutar) — nunca para escribir código. */
	chat(messages: AssistantMessage[]): Promise<string>;
}

async function chatWithClaudeFallback(config: AssistantAdapterConfig['claudeFallback'], messages: AssistantMessage[]): Promise<string> {
	const apiKey = requireEnv(config.apiKeyEnvVar);
	const system = messages.find((message) => message.role === 'system')?.content;
	const conversation = messages.filter((message) => message.role !== 'system');
	const response = await fetch('https://api.anthropic.com/v1/messages', {
		method: 'POST',
		headers: {
			'x-api-key': apiKey,
			'anthropic-version': '2023-06-01',
			'content-type': 'application/json',
		},
		body: JSON.stringify({
			model: config.model,
			max_tokens: 1024,
			...(system ? { system } : {}),
			messages: conversation.map(({ role, content }) => ({ role, content })),
		}),
	});
	if (!response.ok) throw new Error(`Anthropic API ${response.status}: ${await response.text()}`);
	const data = (await response.json()) as { content: Array<{ type: string; text?: string }> };
	return data.content
		.filter((block) => block.type === 'text' && block.text)
		.map((block) => block.text)
		.join('\n');
}

export function createAssistantAdapter(config: AssistantAdapterConfig): AssistantAdapter {
	const ollama = config.ollama
		? createOllamaAdapter({
				baseUrl: config.ollama.baseUrlEnvVar ? requireEnv(config.ollama.baseUrlEnvVar) : undefined,
				model: config.ollama.model,
			})
		: undefined;

	return {
		async chat(messages) {
			if (ollama) {
				// Excepción deliberada a la política general de "sin fallback silencioso"
				// (ver adapters/common/connection.ts): ahí el fallback es entre dos
				// integraciones igual de válidas (API/MCP) y ocultar el fallo sería
				// ocultar un problema real de la integración. Aquí Ollama es una
				// herramienta local opcional de coste cero — que no esté disponible en
				// este momento no es un error a reportar, solo un motivo para usar el
				// modelo pequeño de Claude en su lugar.
				try {
					return await ollama.chat(messages);
				} catch {
					// sigue al fallback
				}
			}
			return chatWithClaudeFallback(config.claudeFallback, messages);
		},
	};
}
