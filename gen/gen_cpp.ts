import * as fs from "fs"
import { getPortableCppInterfacePath, getPortableCppLayoutPath, CrossSystem } from "@/gen/system"
import { dumbHash32 } from "@/gen/util"
import { CrossModule, CrossModuleHead } from "@/def/module"
import { CrossModule_findDirectDeps } from "@/gen/module"
import { CrossType_TopLevel } from "@/def/type"

export async function generateCppInterface(
	system: CrossSystem,
	module: CrossModule,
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

	const deps = CrossModule_findDirectDeps(module)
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
							const depTypeName = CrossType_dependencyCppName(fieldType, module)
							out.write(`${depTypeName} ${fieldName};\n`)
							break
						}
						case "pointer": {
							const depPointedTypeName = CrossType_dependencyCppName(fieldType.pointedType, module)
							const maybeConst = fieldType.mutable ? "" : " const"
							out.write(`${depPointedTypeName}${maybeConst} *${fieldName};\n`)
							break
						}
						case "array": {
							const depItemTypeName = CrossType_dependencyCppName(fieldType.itemType, module)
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
				const depValueTypeName = CrossType_dependencyCppName(type.valueType, module)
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

export async function generateCppLayout(
	system: CrossSystem,
	module: CrossModule,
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
		const fullTypeName = CrossType_fullCppName(type)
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

function CrossType_fullCppName(type: CrossType_TopLevel): string {
	if (!type.head.cpp.namespace) {
		return type.name
	} else {
		return `${type.head.cpp.namespace}::${type.name}`
	}
}

function CrossType_dependencyCppName(type: CrossType_TopLevel, relativeTo: CrossModule): string {
	if (type.head.cpp.namespace === relativeTo.head.cpp.namespace) {
		return type.name
	} else {
		return CrossType_fullCppName(type)
	}
}
