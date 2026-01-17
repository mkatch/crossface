import { PortableSystem } from "@/system"
import { generatePortableCppInterface, generatePortableCppLayout } from "@/gen_cpp"
import { generatePortableTs } from "@/gen_ts"
import { findDirectPortableModuleDependencies, loadPortableModule } from "@/module"
import { createGeneratedHeader } from "@/codegen"
import { generatePortableDepfile } from "@/gen_deps"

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
