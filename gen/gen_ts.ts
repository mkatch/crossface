import { getPortableCppLayoutPath, getPortableTsPath, CrossSystem } from "@/gen/system"
import { CrossModule, CrossModuleHead } from "@/def/module"
import { CodeWriter, dumbHash32 } from "@/gen/util"
import { CrossType, CrossType_TopLevel } from "@/def/type"
import { CrossFunctionParamType } from "@/def/function"
import { CrossType_Struct } from "@/def/struct"
import { CrossType_Enum } from "@/def/enum"
import { CrossType_Pointer } from "@/def/pointer"
import { CrossType_Primitive, CrossType_String } from "@/def/primitive"
import { CrossType_Array } from "@/def/array"

export async function generateTs(
	system: CrossSystem,
	module: CrossModule,
	params: {
		generatedHeader: string
	},
): Promise<void> {
	const { generatedHeader } = params
	const littleEndian = true // In case we ever want to make this configurable.

	const outPath = getPortableTsPath(system, module.head)

	const cppLayoutPath = getPortableCppLayoutPath(system, module.head)
	const layoutStack = new Array<number>()
	await system.execCpp({
		filePath: cppLayoutPath,
		stdout: (line) => {
			const value = Number.parseInt(line, 10)
			if (!isFinite(value)) {
				throw new Error(`Invalid layout stack value: ${line}`)
			}
			layoutStack.push(value)
		},
	})
	layoutStack.reverse() // Popping in reverse order

	checkLayoutHash(layoutStack.pop()!, module.head.filePath)

	const out = new CodeWriter()
	out.write(generatedHeader)

	const runtimeImportLocator = system.dependencyLocator({ type: "system", language: "ts", from: outPath, to: "runtime.ts" })
	out.write(`import { DeferredPortableWrite, writePortableType } from ${runtimeImportLocator}\n\n`)

	const depend = new DependencyTracker(system, module.head)
	const dependencyImportsOut = out.nest()
	out.write(`\n`)

	for (const type of module.types) {
		checkLayoutHash(layoutStack.pop()!, type.name)
		const byteSize = layoutStack.pop()!
		const byteAlign = layoutStack.pop()!

		if (!type.ts.read && !type.ts.write) {
			// If we don't emit code, we still have to drain the layout stack.
			if (type.kind === "struct") {
				for (const _ of Object.keys(type.fields)) {
					layoutStack.pop()
				}
			}
			continue
		}

		if (type.kind === "primitive") {
			const declareCode = type.ts.declareCode({ name: type.name })
			out.write(`export ${declareCode}\n\n`)
			continue
		}

		if (type.kind === "enum") {
			out.write(`export const ${type.name} = {\n`)
			for (const [valueName, value] of Object.entries(type.values)) {
				out.write(`${valueName}: ${value},\n`)
			}
			out.write(`} as const\n\n`)
			out.write(`export type ${type.name} = (typeof ${type.name})[keyof typeof ${type.name}]\n\n`)
			continue
		}

		const fields = new Array<[fieldName: string, fieldType: CrossType, fieldOffset: number]>()
		const singleFields = new Array<[fieldName: string, fieldType: CrossType_Struct | CrossType_Enum | CrossType_Pointer | CrossType_Primitive, fieldOffset: number]>()
		const deferFields = new Array<[fieldName: string, fieldType: CrossType_Array | CrossType_String, fieldOffset: number]>()

		out.write(`export type ${type.name} = {\n`)

		for (const [fieldName, fieldType] of Object.entries(type.fields)) {
			const fieldOffset = layoutStack.pop()!
			fields.push([fieldName, fieldType, fieldOffset])

			switch (fieldType.kind) {
				case "primitive":
				case "struct":
				case "enum": {
					singleFields.push([fieldName, fieldType, fieldOffset])
					const fieldTypeDependency = depend.type(fieldType)
					out.write(`${fieldName}: ${fieldTypeDependency}\n`)
					break
				}
				case "array": {
					deferFields.push([fieldName, fieldType, fieldOffset])
					const itemTypeDependency = depend.type(fieldType.itemType)
					out.write(`${fieldName}: ${itemTypeDependency}[]\n`)
					break
				}
				case "pointer": {
					const pointedTypeDependency = depend.type(fieldType.pointedType)
					out.write(`${fieldName}: Ptr<${pointedTypeDependency}>\n`)
					break
				}
				case "string": {
					deferFields.push([fieldName, fieldType, fieldOffset])
					out.write(`${fieldName}: string\n`)
					break
				}
			}
		}

		out.write(`}\n\n`)

		// Later we process the deferred parts in DFS order using a stack. Pushing the fields in reverse
		// order, ensures that they are visited in the normal order.
		deferFields.reverse()

		out.write(`export namespace ${type.name} {\n`)

		out.write(`export const byteSize = ${byteSize}\n`)
		out.write(`export const byteAlign = ${byteAlign}\n\n`)

		if (type.ts.read) {
			out.write(`export function fromBytes(data: DataView, offset: number): ${type.name} { return {\n`)
			out.write(`return {\n`)

			for (const [fieldName, fieldType, fieldOffset] of fields) {
				switch (fieldType.kind) {
					case "primitive": {
						CrossType_checkTsRead(fieldType)
						const readCode = fieldType.ts.readCode({ offset: `offset + ${fieldOffset}`, littleEndian })
						out.write(`${fieldName}: ${readCode},\n`)
						break
					}
					case "struct":
					case "enum": {
						CrossType_checkTsRead(fieldType)
						const fieldTypeDependency = depend.type(fieldType)
						out.write(`${fieldName}: ${fieldTypeDependency}.fromBytes(data, offset + ${fieldOffset}),\n`)
						break
					}
					case "pointer": {
						const pointedTypeDependency = depend.type(fieldType.pointedType)
						const ptrType = fieldType.mutable ? "PtrMut" : "Ptr"
						out.write(`${fieldName}: data.getUint32(offset + ${fieldOffset}, ${littleEndian}) as ${ptrType}<${pointedTypeDependency}>,\n`)
						break
					}
					case "array":
					case "string":
						throw new Error("Reading arrays or string not implemented yet.")
				}
			}

			out.write(`} }\n\n`)
		}

		if (type.ts.write) {
			out.write(`export function toBytes(value: ${type.name}, data: DataView, offset: number): number {\n`)
			out.write(`return writePortableType(${type.name}, value, data, offset)\n`)
			out.write(`}\n\n`)

			out.write(`export function writePartial(value: ${type.name}, data: DataView, offset: number, defer: DeferredPortableWrite[]): void {\n`)

			for (const [fieldName, fieldType, fieldOffset] of singleFields) {
				switch (fieldType.kind) {
					case "primitive": {
						CrossType_checkTsWrite(fieldType)
						const writeCode = fieldType.ts.writeCode({ value: `value.${fieldName}`, offset: `offset + ${fieldOffset}`, littleEndian })
						out.write(`${writeCode};\n`)
						break
					}
					case "struct":
					case "enum": {
						CrossType_checkTsWrite(fieldType)
						const fieldTypeDependency = depend.type(fieldType)
						out.write(`${fieldTypeDependency}.writePartial(value.${fieldName}, data, offset + ${fieldOffset}, defer)\n`)
						break
					}
					case "pointer": {
						out.write(`data.setUint32(offset + ${fieldOffset}, value.${fieldName}, ${littleEndian})\n`)
						break
					}
				}
			}

			for (const [fieldName, fieldType, fieldOffset] of deferFields) {
				if (fieldType.kind === "array") {
					if (!fieldType.itemType.ts.write) {
						throw new Error(`Type ${fieldType.itemType.name} does not support writing in TypeScript.`)
					}
					out.write(`defer.push({ kind: "array", items: value.${fieldName}, headerOffset: offset + ${fieldOffset}, itemType: ${fieldType.itemType.name} })\n`)
				} else {
					out.write(`defer.push({ kind: "string", value: value.${fieldName}, headerOffset: offset + ${fieldOffset} })\n`)
				}
			}

			out.write(`}\n`)
		}

		out.write(`}\n\n`)
	}

	for (const func of module.functions) {
		out.write(`export type ${func.name} = (`)

		for (const [argName, argType] of Object.entries(func.args)) {
			const argTypeDependency = depend.functionParamType(argType)
			out.write(`${argName}: ${argTypeDependency}, `)
		}

		if (func.returnType) {
			const returnTypeDependency = depend.functionParamType(func.returnType)
			out.write(`) => ${returnTypeDependency}\n\n`)
		} else {
			out.write(") => void\n\n")
		}
	}

	for (const [depHead, importAlias] of depend.importAliases) {
		const depOutPath = getPortableTsPath(system, depHead)
		const depImportLocator = system.dependencyLocator({ type: "user", language: "ts", from: outPath, to: depOutPath })
		dependencyImportsOut.write(`import * as ${importAlias} from ${depImportLocator}\n`)
	}

	await out.writeToFile(outPath)

	system.formatFile({ filePath: outPath, language: "ts" })
}

function checkLayoutHash(actualHash: number, expectedString: string) {
	const expectedHash = dumbHash32(expectedString)
	if (actualHash !== expectedHash) {
		throw new Error(`Layout hash mismatch: expected ${expectedHash} for "${expectedString}", got ${actualHash}`)
	}
}

function CrossType_checkTsRead(type: CrossType_TopLevel) {
	if (!type.ts.read) {
		throw new Error(`Type ${type.name} does not support reading in TypeScript.`)
	}
}

function CrossType_checkTsWrite(type: CrossType_TopLevel) {
	if (!type.ts.write) {
		throw new Error(`Type ${type.name} does not support writing in TypeScript.`)
	}
}

class DependencyTracker {
	importAliases = new Map<CrossModuleHead, string>()

	constructor(
		readonly system: CrossSystem,
		readonly currentHead: CrossModuleHead,
	) {}

	type(dep: CrossType_TopLevel): string {
		if (dep.head === this.currentHead) {
			return dep.name
		}

		if (!dep.head.ts.read && !dep.head.ts.write) {
			throw new Error(`Type ${dep.name} does not emit TypeScript.`)
		}

		let importAlias = this.importAliases.get(dep.head)
		if (!importAlias) {
			importAlias = `imp${this.importAliases.size + 1}`
			this.importAliases.set(dep.head, importAlias)
		}

		return `${importAlias}.${dep.name}`
	}

	functionParamType(paramType: CrossFunctionParamType): string {
		switch (paramType.kind) {
			case "primitive":
			case "enum":
				return this.type(paramType)
			case "pointer": {
				const pointedTypeDependency = this.type(paramType.pointedType)
				const ptrType = paramType.mutable ? "PtrMut" : "Ptr"
				return `${ptrType}<${pointedTypeDependency}>`
			}
			case "string":
				return `CStr`
		}
	}
}
