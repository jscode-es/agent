/**
 * `project.yaml` nunca contiene credenciales en texto plano, solo el nombre
 * de la variable de entorno que las contiene (ver docs/config.md).
 */
export function requireEnv(varName: string): string {
	const value = process.env[varName];
	if (!value) {
		throw new Error(`Falta la variable de entorno "${varName}"`);
	}
	return value;
}
