import { CrossSystem } from "@/gen/system"
import { generateCppInterface, generateCppLayout } from "@/gen/gen_cpp"
import { generateTs } from "@/gen/gen_ts"
import { CrossModule_findDirectDeps, CrossModule_load } from "@/def/module"
import { createGeneratedHeader } from "@/gen/util"
import { generateDepfile } from "@/gen/gen_deps"

export async function generateCrossfaces(system: CrossSystem, params: { inPath: string }): Promise<void> {
	const { inPath } = params
	const module = CrossModule_load(system, inPath)
	const genParams = {
		generatedHeader: createGeneratedHeader(),
	}

	await Promise.all([
		generateCppInterface(system, module, genParams), //
		generateCppLayout(system, module, genParams),
	])
	await generateTs(system, module, genParams)
}

export async function generatePortableDeps(system: CrossSystem, params: { inPath: string }): Promise<void> {
	const { inPath } = params
	const module = CrossModule_load(system, inPath)
	const deps = CrossModule_findDirectDeps(module)
	return generateDepfile(system, module, deps)
}
