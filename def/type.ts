import { CrossType_Array } from "@/def/array"
import { CrossType_Enum } from "@/def/enum"
import { CrossModuleHead } from "@/def/module"
import { CrossType_Pointer } from "@/def/pointer"
import { CrossType_Primitive, CrossType_String } from "@/def/primitive"
import { CrossType_Struct } from "@/def/struct"

export class $CrossType_Base {
	static readonly compound: boolean
	static readonly integral: boolean
}

export class $CrossType_TopLevel_Base extends $CrossType_Base {
	static readonly head: CrossModuleHead
	static readonly declarationIndex: number
	static readonly ts: CrossType_Ts_Base
}

export interface CrossType_Ts_Base {
	readonly read: boolean
	readonly write: boolean
}

export type CrossType_DeclareCodeFn = (params: { name: string }) => string

export type CrossType_TopLevel = CrossType_Primitive | CrossType_Struct | CrossType_Enum

export type CrossType = CrossType_TopLevel | CrossType_Array | CrossType_Pointer | CrossType_String

export function CrossType_is(obj: unknown): obj is CrossType {
	return Object.prototype.isPrototypeOf.call($CrossType_Base, obj as object)
}

export function CrossType_TopLevel_is(obj: unknown): obj is CrossType_TopLevel {
	return CrossType_is(obj) && (obj.kind === "primitive" || obj.kind === "struct" || obj.kind === "enum")
}
