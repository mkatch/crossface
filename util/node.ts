import * as path from "path"
import * as child_process from "child_process"

export function child_process_exec(...command: string[]): Promise<string> {
	const fullCommand = command.join(" ")
	return new Promise((resolve, reject) => {
		child_process.exec(fullCommand, (error, stdout, stderr) => {
			if (error) {
				console.log("Command failed")
				console.log("Command:", fullCommand)
				console.log("=== Begin stdout ===")
				console.log(stdout)
				console.log("=== End stdout ===")
				console.log("=== Begin stderr ===")
				console.log(stderr)
				console.log("=== End stderr ===")
				reject(error)
			} else {
				resolve(stdout)
			}
		})
	})
}

export function path_popExtension(filePath: string): string {
	const ext = path.extname(filePath)
	return filePath.substring(0, filePath.length - ext.length)
}
