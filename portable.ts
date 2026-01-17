export function createPortableModule(params: {
	ts?: {
		read?: boolean
		write?: boolean
	}
	cpp?: {
		preamble?: string
		namespace?: string
	}
}): PortableModuleBuilder {
	return new PortableModuleBuilder({
		filePath: getCallerFile(createPortableModule),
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

class PortableModuleBuilder {
	nextDeclarationIndex = 0

	constructor(public head: PortableHead) {}

	primitive(params: {
		format: "integral" | "simple" | "compound"
		ts?: {
			declare: PortableTypeDeclareCode
			read?: PortablePrimitiveTsReadCode
			write?: PortablePrimitiveTsWriteCode
		}
		cpp?: {
			declare: PortableTypeDeclareCode
		}
	}): PortablePrimitive {
		const { head } = this
		const declarationIndex = this.nextDeclarationIndex++
		return class extends $PortablePrimitive {
			static head = head
			static declarationIndex = declarationIndex
			static compound = params.format === "compound"
			static integral = params.format === "integral"
			static ts = {
				declareCode: params.ts?.declare ?? portableTypeErrorCode,
				readCode: params.ts?.read ?? portableTypeErrorCode,
				writeCode: params.ts?.write ?? portableTypeErrorCode,
				read: params.ts?.read !== undefined,
				write: params.ts?.write !== undefined,
			}
			static cpp = {
				declareCode: params.cpp?.declare ?? portableTypeErrorCode,
			}
		}
	}

	struct(params: {
		fields: Record<string, PortableType>
		ts?: {
			read?: boolean
			write?: boolean
		}
	}): PortableStruct {
		const { head } = this
		const declarationIndex = this.nextDeclarationIndex++
		return class extends $PortableStruct {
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
		valueType: PortablePrimitive
		values: Record<string, number | null>
		ts?: {
			read?: boolean
			write?: boolean
		}
	}): PortableEnum {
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

		return class extends $PortableEnum {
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

	array(itemType: PortablePrimitive | PortableStruct): PortableArray {
		const { head } = this
		return class extends $PortableArray {
			static head = head
			static itemType = itemType
		}
	}

	pointer(
		pointedType: PortableTopLevelType,
		params?: {
			mutable?: boolean
		},
	): PortablePointer {
		const { head } = this
		return class extends $PortablePointer {
			static head = head
			static pointedType = pointedType
			static mutable = params?.mutable ?? false
		}
	}

	string(): PortableString {
		return $PortableString
	}

	function(params?: { args?: Record<string, PortableFunctionParamType>; returns?: PortableFunctionParamType }): PortableFunction {
		const { args = {}, returns } = params ?? {}

		for (const argType of Object.values(args)) {
			if (argType.compound) {
				throw new Error(`Function argument types must be simple (non-compound) or pointer types.`)
			}
		}
		if (returns && returns.compound) {
			throw new Error(`Function return type must be a simple (non-compound) or pointer type.`)
		}

		const { head } = this
		return class extends $PortableFunction {
			static head = head
			static args = args
			static returnType = returns
		}
	}
}

export type PortableHead = {
	filePath: string
	ts: PortableHeadTs
	cpp: PortableHeadCpp
}

export type PortableHeadTs = Readonly<{
	read: boolean
	write: boolean
}>

export type PortableHeadCpp = Readonly<{
	preamble: string
	namespace: string
}>

function portableTypeErrorCode(): string {
	return "<error>"
}

export type PortableTypeDeclareCode = (params: { name: string }) => string

export type PortablePrimitiveTsReadCode = (params: { offset: string; littleEndian: boolean }) => string

export type PortablePrimitiveTsWriteCode = (params: { value: string; offset: string; littleEndian: boolean }) => string

class $PortableTypeBase {
	static readonly compound: boolean
	static readonly integral: boolean
}

class $PortableTopLevelTypeBase extends $PortableTypeBase {
	static readonly head: PortableHead
	static readonly declarationIndex: number
	static readonly ts: PortableTypeBaseTs
}

export interface PortableTypeBaseTs {
	readonly read: boolean
	readonly write: boolean
}

class $PortablePrimitive extends $PortableTopLevelTypeBase {
	static readonly kind = "primitive"
	static readonly ts: PortablePrimitiveTs
	static readonly cpp: PortablePrimitiveCpp
	static readonly integral: boolean
}

export type PortablePrimitive = typeof $PortablePrimitive

export interface PortablePrimitiveTs extends PortableTypeBaseTs {
	declareCode: PortableTypeDeclareCode
	readCode: PortablePrimitiveTsReadCode
	writeCode: PortablePrimitiveTsWriteCode
}

export interface PortablePrimitiveCpp {
	declareCode: PortableTypeDeclareCode
}

class $PortableStruct extends $PortableTopLevelTypeBase {
	static readonly kind = "struct"
	static readonly compound = true
	static readonly integral = false
	static readonly fields: Record<string, PortableType>
}

export type PortableStruct = typeof $PortableStruct

class $PortableEnum extends $PortableTopLevelTypeBase {
	static readonly kind = "enum"
	static readonly compound = false
	static readonly integral = true
	static readonly valueType: PortablePrimitive
	static readonly values: Record<string, number>
}

export type PortableEnum = typeof $PortableEnum

class $PortableArray extends $PortableTypeBase {
	static readonly kind = "array"
	static readonly compound = true
	static readonly integral = false
	static readonly itemType: PortablePrimitive | PortableStruct
}

export type PortableArray = typeof $PortableArray

class $PortableString extends $PortableTypeBase {
	static readonly kind = "string"
	static readonly compound = false
	static readonly integral = true
}

class $PortablePointer extends $PortableTypeBase {
	static readonly kind = "pointer"
	static readonly compound = false
	static readonly integral = true
	static readonly pointedType: PortableTopLevelType
	static readonly mutable: boolean
}

export type PortablePointer = typeof $PortablePointer

export type PortableString = typeof $PortableString

export type PortableType = PortablePrimitive | PortableStruct | PortableEnum | PortableArray | PortablePointer | PortableString

export function isPortableType(obj: unknown): obj is PortableType {
	return Object.prototype.isPrototypeOf.call($PortableTypeBase, obj as object)
}

export type PortableTopLevelType = PortablePrimitive | PortableStruct | PortableEnum

export function isPortableTopLevelType(obj: unknown): obj is PortableTopLevelType {
	return isPortableType(obj) && (obj.kind === "primitive" || obj.kind === "struct" || obj.kind === "enum")
}

export type PortableFunctionParamType = PortablePrimitive | PortableEnum | PortablePointer | PortableString

class $PortableFunction {
	static readonly head: PortableHead
	static readonly args: Record<string, PortableFunctionParamType> = {}
	static readonly returnType: PortableFunctionParamType | undefined
}

export type PortableFunction = typeof $PortableFunction

export function isPortableFunction(obj: unknown): obj is PortableFunction {
	return Object.prototype.isPrototypeOf.call($PortableFunction, obj as object)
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
