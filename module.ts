import { PortableSystem } from "#portable/system.js"
import { isPortableFunction, isPortableTopLevelType, PortableFunction, PortableHead, PortableTopLevelType } from "#portable/portable.js"

export type PortableModule = {
	head: PortableHead
	types: PortableTopLevelType[]
	functions: PortableFunction[]
}

export function loadPortableModule(system: PortableSystem, filePath: string): PortableModule {
	const module = system.requireTs(filePath)

	let head: PortableHead | undefined
	const types = new Array<PortableTopLevelType>()
	const functions = new Array<PortableFunction>()

	for (const member of Object.values(module)) {
		if (isPortableTopLevelType(member)) {
			types.push(member)
		} else if (isPortableFunction(member)) {
			functions.push(member)
		} else {
			continue
		}

		if (!head) {
			head = member.head
		} else if (head !== member.head) {
			throw new Error(`Multiple Portable modules found in: ${filePath}`)
		}
	}

	if (!head) {
		throw new Error(`No declarations found in Portable module: ${filePath}`)
	}

	types.sort((a, b) => a.declarationIndex - b.declarationIndex)

	return { head, types, functions }
}

export function findDirectPortableModuleDependencies(module: PortableModule): PortableHead[] {
	const deps = new Array<PortableHead>()
	for (const type of module.types) {
		switch (type.kind) {
			case "struct":
				for (const fieldType of Object.values(type.fields)) {
					if (isPortableTopLevelType(fieldType) && fieldType.head !== module.head && !deps.includes(fieldType.head)) {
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
