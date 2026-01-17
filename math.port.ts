import { createPortableModule } from "#portable/portable.js"

const port = createPortableModule({
	ts: { read: true, write: true },
	cpp: {
		preamble: "#include <cstdint>",
		namespace: "port",
	},
})

export class vec2 extends port.primitive({
	format: "compound",
	ts: {
		declare: (params) => `type ${params.name} = { x: number, y: number }`,
		read: (params) => `{ x: data.getFloat32(${params.offset}, ${params.littleEndian}), y: data.getFloat32(${params.offset} + 4, ${params.littleEndian}) }`,
		write: (params) => `data.setFloat32(${params.offset}, ${params.value}.x, ${params.littleEndian}); data.setFloat32(${params.offset} + 4, ${params.value}.y, ${params.littleEndian})`,
	},
	cpp: {
		declare: (params) => `struct ${params.name} { float x; float y; };`,
	},
}) {}

export class vec2i extends port.primitive({
	format: "compound",
	ts: {
		declare: (params) => `type ${params.name} = { x: number, y: number }`,
		read: (params) => `{ x: data.getInt32(${params.offset}, ${params.littleEndian}), y: data.getInt32(${params.offset} + 4, ${params.littleEndian}) }`,
		write: (params) => `data.setInt32(${params.offset}, ${params.value}.x, ${params.littleEndian}); data.setInt32(${params.offset} + 4, ${params.value}.y, ${params.littleEndian})`,
	},
	cpp: {
		declare: (params) => `struct ${params.name} { int32_t x; int32_t y; };`,
	},
}) {}

export class vec2u extends port.primitive({
	format: "compound",
	ts: {
		declare: (params) => `type ${params.name} = { x: number, y: number }`,
		read: (params) => `{ x: data.getUint32(${params.offset}, ${params.littleEndian}), y: data.getUint32(${params.offset} + 4, ${params.littleEndian}) }`,
		write: (params) => `data.setUint32(${params.offset}, ${params.value}.x, ${params.littleEndian}); data.setUint32(${params.offset} + 4, ${params.value}.y, ${params.littleEndian})`,
	},
	cpp: {
		declare: (params) => `struct ${params.name} { uint32_t x; uint32_t y; };`,
	},
}) {}
