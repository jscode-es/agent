import type { ConnectionMode, McpConnectionConfig } from './types.js';

/**
 * Política de conexión de todos los adapters: API siempre que esté configurada,
 * MCP solo como fallback cuando no lo esté. No hay fallback silencioso en
 * tiempo de ejecución si la API falla — eso ocultaría errores reales de la
 * integración en vez de exponerlos.
 */
export function resolveMode(hasApiConfig: boolean, mcp: McpConnectionConfig | undefined): ConnectionMode {
	if (hasApiConfig) return 'api';
	if (mcp) return 'mcp';
	throw new Error('No hay conexión API ni MCP configurada para este adapter');
}
