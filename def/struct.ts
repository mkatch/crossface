import { $CrossType_TopLevel_Base, CrossType } from "@/def/type"

export class $CrossType_Struct extends $CrossType_TopLevel_Base {
	static readonly kind = "struct"
	static readonly compound = true
	static readonly integral = false
	static readonly fields: Record<string, CrossType>
}

export type CrossType_Struct = typeof $CrossType_Struct
