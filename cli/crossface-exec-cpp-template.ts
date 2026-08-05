import * as fs from "fs"
import * as readline from "readline"
import * as path from "path"
import { child_process_exec, path_popExtension } from "@/util/node"
import { program } from "@third_party/commander"

program //
	.option("--cmake <target>", "Name of the CMake target to infer from")
	.requiredOption("--out <path>", "Output path for the generated command template file.")
	.action(execCppTemplateCommand)
	.parse()

async function execCppTemplateCommand(params: { cmake?: string; out: string }) {
	if (params.cmake) {
		execCppTemplateCommand_cmake({
			templateTargetName: params.cmake,
			outPath: params.out,
		})
	} else {
		throw new Error("Unspecified mode. One of: --cmake, must be provided.")
	}
}

async function execCppTemplateCommand_cmake(params: { templateTargetName: string; outPath: string }) {
	const { templateTargetName, outPath } = params

	if (!/^[a-zA-Z0-9_\-]+$/.test(templateTargetName)) {
		throw new Error(`Expected target name to be simple alphanumeric token with underscores or dashes, got: ${templateTargetName}`)
	}

	const cmakeCacheStream = fs.createReadStream("CMakeCache.txt")
	const cmakeCacheLines = readline.createInterface({
		input: cmakeCacheStream,
		crlfDelay: Infinity,
	})

	const cacheVariables = {
		generator: {
			prefix: "CMAKE_GENERATOR:INTERNAL=",
			value: "",
		},
		makeExecutable: {
			prefix: "CMAKE_MAKE_PROGRAM:FILEPATH=",
			value: "",
		},
	}
	for await (const line of cmakeCacheLines) {
		for (const cacheVariable of Object.values(cacheVariables)) {
			if (line.startsWith(cacheVariable.prefix)) {
				cacheVariable.value = line.substring(cacheVariable.prefix.length).trim()
			}
		}
	}

	console.log("Detected following CMake configuration:")
	console.log(JSON.stringify(cacheVariables, null, 2))

	if (!cacheVariables.generator.value) {
		throw new Error("Unable to determine CMake generator")
	}
	if (cacheVariables.generator.value !== "Ninja") {
		throw new Error(`Only Ninja generator is supported currently.`)
	}
	if (!cacheVariables.makeExecutable.value) {
		throw new Error("Unable to determine Make executable")
	}

	const [templateInputsContents, templateCommandsContents] = await Promise.all([
		child_process_exec(cacheVariables.makeExecutable.value, "-t inputs", templateTargetName), //
		child_process_exec(cacheVariables.makeExecutable.value, "-t commands", templateTargetName),
	])
	console.log("Detected template inputs:")
	console.log(templateInputsContents)

	const templateInputs = templateInputsContents.split("\n").map((line) => line.trim())
	if (templateInputs.length < 2) {
		throw new Error("Expected at least two template input (source and object file).")
	}

	const [templateSourcePath, templateObjectPath] = templateInputs
	if (!templateSourcePath.endsWith(".cpp")) {
		throw new Error(`Expected first template input to be a .cpp source file, got: ${templateSourcePath}`)
	}
	if (!templateObjectPath.endsWith(".o") && !templateObjectPath.endsWith(".obj")) {
		throw new Error(`Expected second template input to be an .o or .obj object file, got: ${templateObjectPath}`)
	}

	let commandContents = templateCommandsContents

	const outputDir = path.dirname(templateObjectPath)
	const templateObjectPathNoExtension = path_popExtension(templateObjectPath)
	const intermediateSubstitution = path.join(outputDir, "${REL_SRC_PATH}")
	commandContents = commandContents.replaceAll(templateObjectPathNoExtension, intermediateSubstitution)

	const sourceSubstitution = "${SRC_PATH}"
	commandContents = commandContents.replaceAll(templateSourcePath, sourceSubstitution)

	let nextCommandContents = ""
	let scanEnd = 0
	for (const match of commandContents.matchAll(new RegExp(`\\W(${templateTargetName})(\\W|$)`, "gm"))) {
		const matchStart = match.index
		const matchEnd = matchStart + match[0].length
		const isPartOfTargetDir = commandContents.endsWith("CMakeFiles", matchStart) && commandContents.startsWith("dir", matchEnd)
		if (isPartOfTargetDir) {
			nextCommandContents += commandContents.substring(scanEnd, matchEnd)
		} else {
			nextCommandContents += commandContents.substring(scanEnd, matchStart + 1) + "${EXE_PATH}" + match[2]
		}
		scanEnd = matchEnd
	}
	nextCommandContents += commandContents.substring(scanEnd)
	commandContents = nextCommandContents

	await fs.promises.writeFile(params.outPath, commandContents)
}
