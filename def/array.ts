import { $CrossType_Base } from "@/def/type"
import { CrossType_Primitive } from "@/def/primitive"
import { CrossType_Struct } from "@/def/struct"

export class $CrossType_Array extends $CrossType_Base {
	static readonly kind = "array"
	static readonly compound = true
	static readonly integral = false
	static readonly itemType: CrossType_Primitive | CrossType_Struct
}

export type CrossType_Array = typeof $CrossType_Array
