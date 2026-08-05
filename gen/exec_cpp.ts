import * as path from "path"
import * as fs from "fs"
import { CrossSystem } from "@/gen/system"
import { child_process_exec } from "@/util/node"

export function buildExecCppFromCommandTemplateFile(templateFilePath: string): CrossSystem["execCpp"] {
	let templateFileContentPromise: Promise<string> | null = null

	return async function execCpp({ sourceCode, relativePathHint }) {
		templateFileContentPromise ??= fs.promises.readFile(templateFilePath, "utf-8")

		const outDir = path.dirname(relativePathHint)
		const relSrcPath = relativePathHint
		const srcPath = path.resolve(relSrcPath)

		const sourceWrittenPromise = (async function writeSource() {
			await fs.promises.mkdir(outDir, { recursive: true })
			await fs.promises.writeFile(srcPath, sourceCode)
		})()

		const baseName = path.basename(relativePathHint)
		const exePath = path.format({ dir: outDir, name: baseName, ext: ".exe" })

		const templateFileContent = await templateFileContentPromise
		const commands = templateFileContent //
			.replaceAll("${SRC_PATH}", srcPath)
			.replaceAll("${REL_SRC_PATH}", relSrcPath)
			.replaceAll("${EXE_PATH}", exePath)
			.split("\n")
			.map((line) => line.trim())
			.filter((line) => line.length > 0)

		await sourceWrittenPromise

		for (const command of commands) {
			await child_process_exec(command)
		}

		const result = await child_process_exec(exePath)
		return result
	}
}
