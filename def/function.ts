import { CrossType_Enum } from "@/def/enum"
import { CrossModuleHead } from "@/def/module"
import { CrossType_Pointer } from "@/def/pointer"
import { CrossType_Primitive, CrossType_String } from "@/def/primitive"

export type CrossFunctionParamType = CrossType_Primitive | CrossType_Enum | CrossType_Pointer | CrossType_String

export class $CrossFunction {
	static readonly head: CrossModuleHead
	static readonly args: Record<string, CrossFunctionParamType> = {}
	static readonly returnType: CrossFunctionParamType | undefined
}

export type CrossFunction = typeof $CrossFunction

export function CrossFunction_is(obj: unknown): obj is CrossFunction {
	return Object.prototype.isPrototypeOf.call($CrossFunction, obj as object)
}
