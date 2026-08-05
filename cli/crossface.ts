import { program } from "@third_party/commander"

program //
	.name("crossface")
	.description("crossface CLI")
	.command("exec-cpp-template", "Build a template for executing C++ code via command line.")
	.command("exec-cpp", "Execute C++ code via command line using a template.")
	.parse()
