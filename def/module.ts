import { CrossFunction } from "@/def/function"
import { CrossType_TopLevel } from "@/def/type"

export type CrossModule = {
	head: CrossModuleHead
	types: CrossType_TopLevel[]
	functions: CrossFunction[]
}

export type CrossModuleHead = {
	filePath: string
	ts: CrossModule_Ts
	cpp: CrossModule_Cpp
}

export type CrossModule_Ts = {
	read: boolean
	write: boolean
}

export type CrossModule_Cpp = {
	preamble: string
	namespace: string
}
