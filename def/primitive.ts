import { $CrossType_Base, $CrossType_TopLevel_Base, CrossType_DeclareCodeFn, CrossType_TopLevel, CrossType_Ts_Base } from "@/def/type"

export class $CrossType_Primitive extends $CrossType_TopLevel_Base {
	static readonly kind = "primitive"
	static readonly ts: CrossType_Primitive_Ts
	static readonly cpp: CrossType_Primitive_Cpp
	static readonly integral: boolean
}

export type CrossType_Primitive = typeof $CrossType_Primitive

export interface CrossType_Primitive_Ts extends CrossType_Ts_Base {
	declareCode: CrossType_DeclareCodeFn
	readCode: CrossType_Primitive_ReadCodeFn
	writeCode: CrossType_Primitive_WriteCodeFn
}

export interface CrossType_Primitive_Cpp {
	declareCode: CrossType_DeclareCodeFn
}

export type CrossType_Primitive_ReadCodeFn = (params: { offset: string; littleEndian: boolean }) => string

export type CrossType_Primitive_WriteCodeFn = (params: { value: string; offset: string; littleEndian: boolean }) => string

export class $CrossType_String extends $CrossType_Base {
	static readonly kind = "string"
	static readonly compound = false
	static readonly integral = false
}

export type CrossType_String = typeof $CrossType_String
