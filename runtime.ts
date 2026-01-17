const UTF8_ENCODER = new TextEncoder()

type WritablePortableType<T> = {
	byteSize: number
	byteAlign: number
	writePartial: (value: T, data: DataView, offset: number, defer: DeferredPortableWrite[]) => void
}

export interface DeferredPortableWriteBase {
	headerOffset: number
}

export interface DeferredStringPortableWrite extends DeferredPortableWriteBase {
	kind: "string"
	value: string
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export interface DeferredArrayPortableWrite<T = any> extends DeferredPortableWriteBase {
	kind: "array"
	items: T[]
	itemType: WritablePortableType<T>
}

export type DeferredPortableWrite = DeferredStringPortableWrite | DeferredArrayPortableWrite

function alignPositiveInteger(value: number, align: number): number {
	return value + ((align - (value % align)) % align)
}

export function writePortableType<T>(type: WritablePortableType<T>, value: T, data: DataView, offset: number): number {
	const offset0 = offset
	const defer = new Array<DeferredPortableWrite>()
	type.writePartial(value, data, offset, defer)

	while (defer.length > 0) {
		const d = defer.pop()!
		const { headerOffset } = d
		let bodyOffset: number
		let bodySize: number

		if (d.kind === "string") {
			const encodeResult = UTF8_ENCODER.encodeInto(d.value, new Uint8Array(data.buffer, offset))
			data.setUint8(offset + encodeResult.written, 0)
			bodyOffset = offset
			bodySize = encodeResult.written + 1
		} else {
			const {
				items,
				itemType: { byteSize: itemSize, byteAlign: itemAlign, writePartial: writeItemPartial },
			} = d

			offset = alignPositiveInteger(offset, itemAlign)
			bodyOffset = offset
			bodySize = items.length * itemSize

			// Process in reverse order to ensure forward order when popping from the `defer` stack.
			for (let j = items.length - 1; j >= 0; --j) {
				writeItemPartial(items[j], data, offset + j * itemSize, defer)
			}
		}

		data.setUint32(headerOffset, bodyOffset - headerOffset, true)
		data.setUint32(headerOffset + 4, bodySize, true)

		offset += bodySize
	}

	return offset - offset0
}
