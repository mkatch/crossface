import { CrossFunction, CrossFunction_is } from "@/def/function"
import { CrossModule, CrossModuleHead } from "@/def/module"
import { CrossType_TopLevel, CrossType_TopLevel_is } from "@/def/type"
import { CrossSystem } from "@/gen/system"

export function CrossModule_load(system: CrossSystem, filePath: string): CrossModule {
	const module = system.requireTs(filePath)

	let head: CrossModuleHead | undefined
	const types = new Array<CrossType_TopLevel>()
	const functions = new Array<CrossFunction>()

	for (const member of Object.values(module)) {
		if (CrossType_TopLevel_is(member)) {
			types.push(member)
		} else if (CrossFunction_is(member)) {
			functions.push(member)
		} else {
			continue
		}

		if (!head) {
			head = member.head
		} else if (head !== member.head) {
			throw new Error(`Multiple modules found in: ${filePath}`)
		}
	}

	if (!head) {
		throw new Error(`No module declarations found in file: ${filePath}`)
	}

	types.sort((a, b) => a.declarationIndex - b.declarationIndex)

	return { head, types, functions }
}

export function CrossModule_findDirectDeps(module: CrossModule): CrossModuleHead[] {
	const deps = new Array<CrossModuleHead>()
	for (const type of module.types) {
		switch (type.kind) {
			case "struct":
				for (const fieldType of Object.values(type.fields)) {
					if (CrossType_TopLevel_is(fieldType) && fieldType.head !== module.head && !deps.includes(fieldType.head)) {
						deps.push(fieldType.head)
					}
				}
				break

			case "enum":
				deps.push(type.valueType.head)
				break

			case "primitive":
				break
		}
	}
	return deps
}
