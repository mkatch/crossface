import * as fs from "fs"
import { findDirectPortableModuleDependencies, PortableModule } from "#portable/module.js"
import { getPortableCppInterfacePath, getPortableCppLayoutPath, PortableSystem } from "#portable/system.js"
import { dumbHash32 } from "#util/codegen.js"
import { PortableHead, PortableTopLevelType } from "#portable/portable.js"

export async function generatePortableCppInterface(
	system: PortableSystem,
	module: PortableModule,
	params: {
		generatedHeader: string
	},
): Promise<void> {
	const { generatedHeader } = params

	const outPath = getPortableCppInterfacePath(system, module.head)
	const out = fs.createWriteStream(outPath)

	out.write(`#pragma once\n\n`)
	out.write(generatedHeader)

	out.write("// Preamble start\n")
	if (module.head.cpp.preamble) {
		out.write(module.head.cpp.preamble)
	}
	out.write("\n// Preamble end\n\n")

	const runtimeIncludeLocator = system.dependencyLocator({ type: "system", language: "cpp", from: outPath, to: "runtime.h" })
	out.write(`#include ${runtimeIncludeLocator}\n`)

	const deps = findDirectPortableModuleDependencies(module)
	for (const dep of deps) {
		const depPath = getPortableCppInterfacePath(system, dep)
		const depIncludeLocator = system.dependencyLocator({ type: "user", language: "cpp", from: outPath, to: depPath })
		out.write(`#include ${depIncludeLocator}\n`)
	}

	if (module.head.cpp.namespace) {
		out.write(`namespace ${module.head.cpp.namespace} {\n`)
	}

	for (const type of module.types) {
		switch (type.kind) {
			case "primitive": {
				out.write(type.cpp.declareCode({ name: type.name }))
				out.write("\n")
				break
			}
			case "struct": {
				out.write(`struct ${type.name} {\n`)
				for (const [fieldName, fieldType] of Object.entries(type.fields)) {
					switch (fieldType.kind) {
						case "primitive":
						case "struct":
						case "enum": {
							const depTypeName = getPortableTypeCppDependencyName(module.head, fieldType)
							out.write(`${depTypeName} ${fieldName};\n`)
							break
						}
						case "pointer": {
							const depPointedTypeName = getPortableTypeCppDependencyName(module.head, fieldType.pointedType)
							const maybeConst = fieldType.mutable ? "" : " const"
							out.write(`${depPointedTypeName}${maybeConst} *${fieldName};\n`)
							break
						}
						case "array": {
							const depItemTypeName = getPortableTypeCppDependencyName(module.head, fieldType.itemType)
							out.write(`port::Array<${depItemTypeName}> ${fieldName};\n`)
							break
						}
						case "string":
							out.write(`port::String ${fieldName};\n`)
							break
					}
				}
				out.write(`};\n`)
				break
			}
			case "enum": {
				const depValueTypeName = getPortableTypeCppDependencyName(module.head, type.valueType)
				out.write(`enum class ${type.name} : ${depValueTypeName} {\n`)
				for (const [caseName, value] of Object.entries(type.values)) {
					out.write(`${caseName} = ${value},\n`)
				}
				out.write(`};\n\n`)
				break
			}
		}
	}

	if (module.head.cpp.namespace) {
		out.write(`}\n`)
	}

	await new Promise((resolve) => out.end(resolve))

	system.formatFile({ filePath: outPath, language: "cpp" })
}

export async function generatePortableCppLayout(
	system: PortableSystem,
	module: PortableModule,
	params: {
		generatedHeader: string
	},
): Promise<void> {
	const { generatedHeader } = params

	const outPath = getPortableCppLayoutPath(system, module.head)
	const out = fs.createWriteStream(outPath)

	out.write(generatedHeader)

	out.write(`#include <cstddef>\n#include <cstdio>\n`)

	const interfacePath = getPortableCppInterfacePath(system, module.head)
	const interfaceIncludeLocator = system.dependencyLocator({ type: "user", language: "cpp", from: outPath, to: interfacePath })
	out.write(`#include ${interfaceIncludeLocator}\n\n`)

	out.write(`size_t const LAYOUT[] = {\n`)

	const moduleFilePathHash = dumbHash32(module.head.filePath)
	out.write(`${moduleFilePathHash}, // ${module.head.filePath}\n`)

	for (const type of module.types) {
		const fullTypeName = getPortableTypeFullCppName(type)
		const nameHash = dumbHash32(type.name)
		out.write(`${nameHash}, // ${type.name}\n`)
		out.write(`sizeof(${fullTypeName}), alignof(${fullTypeName}),\n`)

		switch (type.kind) {
			case "primitive":
			case "enum":
				break
			case "struct":
				for (const fieldName of Object.keys(type.fields)) {
					out.write(`offsetof(${fullTypeName}, ${fieldName}),\n`)
				}
				break
		}
	}

	out.write(`};\n\n`)

	out.write(`int main() {\n`)
	out.write(`\tsize_t const *end = LAYOUT + sizeof(LAYOUT) / sizeof(LAYOUT[0]);\n`)
	out.write(`\tfor (size_t const *it = LAYOUT; it != end; ++it) {\n`)
	out.write(`\t\tprintf("%zu\\n", *it);\n`)
	out.write(`\t}\n`)
	out.write(`\treturn 0;\n`)
	out.write(`}\n`)

	await new Promise((resolve) => out.end(resolve))
}

function getPortableTypeFullCppName(type: PortableTopLevelType): string {
	if (!type.head.cpp.namespace) {
		return type.name
	} else {
		return `${type.head.cpp.namespace}::${type.name}`
	}
}

function getPortableTypeCppDependencyName(currentHead: PortableHead, type: PortableTopLevelType): string {
	if (type.head.cpp.namespace === currentHead.cpp.namespace) {
		return type.name
	} else {
		return getPortableTypeFullCppName(type)
	}
}
