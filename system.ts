import * as path from "path"
import Module from "module"
import { PortableHead } from "#portable/portable.js"

export interface PortableSystem {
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
		filePath: string //
		stdout: (line: string) => void
	}): Promise<void>
}

function getPortableOutPath(system: PortableSystem, head: PortableHead, extension: `.${string}`): string {
	const directOutPath = system.outPath(head.filePath)
	const originalExtension = path.extname(directOutPath)
	const outPath = directOutPath.slice(0, directOutPath.length - originalExtension.length) + extension
	return outPath
}

export function getPortableCppInterfacePath(system: PortableSystem, head: PortableHead): string {
	return getPortableOutPath(system, head, ".h")
}

export function getPortableCppLayoutPath(system: PortableSystem, head: PortableHead): string {
	return getPortableOutPath(system, head, ".layout.cpp")
}

export function getPortableTsPath(system: PortableSystem, head: PortableHead): string {
	return getPortableOutPath(system, head, ".ts")
}

export function getPortableDepfilePath(system: PortableSystem, head: PortableHead): string {
	return getPortableOutPath(system, head, ".d")
}
