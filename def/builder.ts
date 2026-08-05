import { CrossType, CrossType_DeclareCodeFn, CrossType_TopLevel } from "@/def/type"
import { CrossModuleHead } from "@/def/module"
import { $CrossType_Primitive, $CrossType_String, CrossType_Primitive, CrossType_Primitive_ReadCodeFn, CrossType_Primitive_WriteCodeFn, CrossType_String } from "@/def/primitive"
import { $CrossType_Struct, CrossType_Struct } from "@/def/struct"
import { $CrossType_Enum, CrossType_Enum } from "@/def/enum"
import { $CrossType_Array, CrossType_Array } from "@/def/array"
import { $CrossType_Pointer, CrossType_Pointer } from "@/def/pointer"
import { $CrossFunction, CrossFunction, CrossFunctionParamType } from "@/def/function"

export function defineModule(params: {
	ts?: {
		read?: boolean
		write?: boolean
	}
	cpp?: {
		preamble?: string
		namespace?: string
	}
}): CrossModuleBuilder {
	return new CrossModuleBuilder({
		filePath: getCallerFile(defineModule),
		ts: {
			read: params.ts?.read ?? false,
			write: params.ts?.write ?? false,
		},
		cpp: {
			preamble: params.cpp?.preamble ?? "",
			namespace: params.cpp?.namespace ?? "",
		},
	})
}

class CrossModuleBuilder {
	nextDeclarationIndex = 0

	constructor(public head: CrossModuleHead) {}

	primitive(params: {
		format: "integral" | "simple" | "compound"
		ts?: {
			declare: CrossType_DeclareCodeFn
			read?: CrossType_Primitive_ReadCodeFn
			write?: CrossType_Primitive_WriteCodeFn
		}
		cpp?: {
			declare: CrossType_DeclareCodeFn
		}
	}): CrossType_Primitive {
		const { head } = this
		const declarationIndex = this.nextDeclarationIndex++
		return class extends $CrossType_Primitive {
			static head = head
			static declarationIndex = declarationIndex
			static compound = params.format === "compound"
			static integral = params.format === "integral"
			static ts = {
				declareCode: params.ts?.declare ?? missingCodeFn,
				readCode: params.ts?.read ?? missingCodeFn,
				writeCode: params.ts?.write ?? missingCodeFn,
				read: params.ts?.read !== undefined,
				write: params.ts?.write !== undefined,
			}
			static cpp = {
				declareCode: params.cpp?.declare ?? missingCodeFn,
			}
		}
	}

	struct(params: {
		fields: Record<string, CrossType>
		ts?: {
			read?: boolean
			write?: boolean
		}
	}): CrossType_Struct {
		const { head } = this
		const declarationIndex = this.nextDeclarationIndex++
		return class extends $CrossType_Struct {
			static head = head
			static declarationIndex = declarationIndex
			static fields = params.fields
			static ts = {
				read: params?.ts?.read ?? head.ts.read,
				write: params?.ts?.write ?? head.ts.write,
			}
		}
	}

	enum(params: {
		valueType: CrossType_Primitive
		values: Record<string, number | null>
		ts?: {
			read?: boolean
			write?: boolean
		}
	}): CrossType_Enum {
		if (!params.valueType.integral) {
			throw new Error(`Enum valueType must be an integral primitive type.`)
		}

		const { head } = this
		const declarationIndex = this.nextDeclarationIndex++

		let iota = 0
		const values = Object.fromEntries(
			Object.entries(params.values).map(([key, value]) => {
				if (value === null) {
					value = iota
				} else {
					iota = value
				}
				iota++
				return [key, value]
			}),
		)

		return class extends $CrossType_Enum {
			static head = head
			static declarationIndex = declarationIndex
			static valueType = params.valueType
			static values = values
			static ts = {
				read: params?.ts?.read ?? head.ts.read,
				write: params?.ts?.write ?? head.ts.write,
			}
		}
	}

	array(itemType: CrossType_Primitive | CrossType_Struct): CrossType_Array {
		const { head } = this
		return class extends $CrossType_Array {
			static head = head
			static itemType = itemType
		}
	}

	pointer(
		pointedType: CrossType_TopLevel,
		params?: {
			mutable?: boolean
		},
	): CrossType_Pointer {
		const { head } = this
		return class extends $CrossType_Pointer {
			static head = head
			static pointedType = pointedType
			static mutable = params?.mutable ?? false
		}
	}

	string(): CrossType_String {
		return $CrossType_String
	}

	function(params?: { args?: Record<string, CrossFunctionParamType>; returns?: CrossFunctionParamType }): CrossFunction {
		const { args = {}, returns } = params ?? {}
		const { head } = this
		return class extends $CrossFunction {
			static head = head
			static args = args
			static returnType = returns
		}
	}
}

function missingCodeFn(): string {
	return "<missing code function>"
}

function getCallerFile(constructorOp: Function): string {
	if (!("prepareStackTrace" in Error) || !("captureStackTrace" in Error)) {
		return "-- caller file not available in this environment --"
	}
	// eslint-disable-next-line @typescript-eslint/unbound-method
	const originalPrepareStackTrace = Error.prepareStackTrace
	try {
		Error.prepareStackTrace = (_, stack) => stack[0].getFileName()
		const obj: { stack?: string } = {}
		Error.captureStackTrace(obj, constructorOp)
		if (obj.stack === undefined) {
			throw new Error("Failed to generate stack trace.")
		}
		const fileUrl = obj.stack
		if (fileUrl.startsWith("file://")) {
			return fileUrl.substring("file://".length)
		} else {
			return fileUrl
		}
	} finally {
		Error.prepareStackTrace = originalPrepareStackTrace
	}
}
