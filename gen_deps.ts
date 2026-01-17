import * as fs from "fs"
import { getPortableCppInterfacePath, getPortableCppLayoutPath, getPortableDepfilePath, PortableSystem } from "#portable/system.js"
import { PortableModule } from "#portable/module.js"
import { PortableHead } from "#portable/portable.js"

export function generatePortableDepfile(system: PortableSystem, module: PortableModule, deps: PortableHead[]): Promise<void> {
	const outPath = getPortableDepfilePath(system, module.head)
	const out = fs.createWriteStream(outPath)

	const SEPARATOR_PATTERN = /[ \t]/g
	function escapeSeparators(str: string): string {
		return str.replaceAll(SEPARATOR_PATTERN, "\\$&")
	}

	const cppInterfaceTarget = escapeSeparators(getPortableCppInterfacePath(system, module.head))
	const cppLayoutTarget = escapeSeparators(getPortableCppLayoutPath(system, module.head))
	out.write(`${cppInterfaceTarget} \\\n${cppLayoutTarget}: \\\n`)

	for (const dep of deps) {
		const depPath = escapeSeparators(getPortableCppInterfacePath(system, dep))
		out.write(`\t${depPath} \\\n`)
	}

	return new Promise((resolve) => out.end(resolve))
}
