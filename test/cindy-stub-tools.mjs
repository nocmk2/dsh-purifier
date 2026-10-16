/**
 * The stand-in for `@deepseek-ai/dsh-tools` on a machine with no `dsh` to
 * borrow the real registry from.
 *
 * It is deliberately not a silent no-op. It keeps the one promise this
 * bundle's tool depends on — `timeoutMs`, when given, is a positive finite
 * number — and it checks the shape the real `defineTool` compiles, so a
 * malformed declaration still fails here instead of passing because nothing
 * looked at it. What it cannot do is compile the parameter DSL into JSON
 * Schema; that step is the real registry's, and `npm run core` is where a
 * booted profile exercises it.
 */

/**
 * Hand the definition back, having refused one the real registry would refuse.
 * @param options - the tool definition.
 * @returns the same definition.
 */
export function defineTool(options) {
	if (options === null || typeof options !== 'object') throw new Error('defineTool: a definition is required')
	if (typeof options.name !== 'string' || options.name === '') throw new Error('defineTool: name is required')
	if (typeof options.description !== 'string' || options.description === '') throw new Error(`defineTool(${options.name}): description is required`)
	if (options.parameters === null || typeof options.parameters !== 'object') throw new Error(`defineTool(${options.name}): parameters are required`)
	if (options.output === null || typeof options.output !== 'object' || options.output.schema === undefined) throw new Error(`defineTool(${options.name}): an output schema is required`)
	if (typeof options.execute !== 'function') throw new Error(`defineTool(${options.name}): execute is required`)
	if (options.timeoutMs !== undefined && (!Number.isFinite(options.timeoutMs) || options.timeoutMs <= 0)) {
		throw new Error(`defineTool(${options.name}): timeoutMs must be a positive finite number`)
	}
	return options
}
