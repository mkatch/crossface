import * as path from "path"
import Module from "module"
import { CrossModuleHead } from "@/def/module"

export interface CrossSystem {
	outPath(inPath: string): string

	dependencyLocator(params: {
		type: "system" | "user" //
		language: "cpp" | "ts"
		from: string
		to: string
	}): string

	formatFile(params: {
		filePath: string //
		language: "cpp" | "ts"
	}): void

	requireTs(filePath: string): Module

	execCpp(params: {
		sourceCode: string //
		relativePathHint: `${string}.cpp`
	}): Promise<string>
}

function getPortableOutPath(system: CrossSystem, head: CrossModuleHead, extension: `.${string}`): string {
	const directOutPath = system.outPath(head.filePath)
	const originalExtension = path.extname(directOutPath)
	const outPath = directOutPath.slice(0, directOutPath.length - originalExtension.length) + extension
	return outPath
}

export function getPortableCppInterfacePath(system: CrossSystem, head: CrossModuleHead): string {
	return getPortableOutPath(system, head, ".h")
}

export function getPortableCppLayoutPath(system: CrossSystem, head: CrossModuleHead): string {
	return getPortableOutPath(system, head, ".layout.cpp")
}

export function getPortableTsPath(system: CrossSystem, head: CrossModuleHead): string {
	return getPortableOutPath(system, head, ".ts")
}

export function getPortableDepfilePath(system: CrossSystem, head: CrossModuleHead): string {
	return getPortableOutPath(system, head, ".d")
}
