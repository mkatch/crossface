import * as fs from "fs"
import * as readline from "readline"
import * as path from "path"
import { child_process_exec, path_popExtension } from "@/util/node"
import { program } from "@third_party/commander"
import { buildExecCppFromCommandTemplateFile } from "@/gen/exec_cpp"

program //
	.requiredOption("--template <path>", "Name of the command template file.")
	.action(execCppCommand)
	.parse()

async function execCppCommand(params: { template: string }) {
	const { template } = params

	const execCpp = buildExecCppFromCommandTemplateFile(template)

	const sourceCode = `
#include <iostream>
int main() {
  std::cout << "Hello, Crossface!" << std::endl;
  return 0;
}
`

	const result = await execCpp({ sourceCode, relativePathHint: "hello.cpp" })

	console.log(result)
}
