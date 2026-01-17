import { PortableSystem } from "#portable/system.js"
import { generatePortableCppInterface, generatePortableCppLayout } from "#portable/gen_cpp.js"
import { generatePortableTs } from "#portable/gen_ts.js"
import { findDirectPortableModuleDependencies, loadPortableModule } from "#portable/module.js"
import { createGeneratedHeader } from "#util/codegen.js"
import { generatePortableDepfile } from "#portable/gen_deps.js"

export async function generatePortables(system: PortableSystem, params: { inPath: string }): Promise<void> {
	const { inPath } = params
	const module = loadPortableModule(system, inPath)
	const genParams = {
		generatedHeader: createGeneratedHeader(),
	}

	await Promise.all([
		generatePortableCppInterface(system, module, genParams), //
		generatePortableCppLayout(system, module, genParams),
	])
	await generatePortableTs(system, module, genParams)
}

export async function generatePortableDeps(system: PortableSystem, params: { inPath: string }): Promise<void> {
	const { inPath } = params
	const module = loadPortableModule(system, inPath)
	const deps = findDirectPortableModuleDependencies(module)
	return generatePortableDepfile(system, module, deps)
}
