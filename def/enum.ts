import { $CrossType_TopLevel_Base } from "@/def/type"
import { CrossType_Primitive } from "@/def/primitive"

export class $CrossType_Enum extends $CrossType_TopLevel_Base {
	static readonly kind = "enum"
	static readonly compound = false
	static readonly integral = true
	static readonly valueType: CrossType_Primitive
	static readonly values: Record<string, number>
}

export type CrossType_Enum = typeof $CrossType_Enum
