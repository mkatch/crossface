import { $CrossType_Base, CrossType_TopLevel } from "@/def/type"

export class $CrossType_Pointer extends $CrossType_Base {
	static readonly kind = "pointer"
	static readonly compound = false
	static readonly integral = true
	static readonly pointedType: CrossType_TopLevel
	static readonly mutable: boolean
}

export type CrossType_Pointer = typeof $CrossType_Pointer
