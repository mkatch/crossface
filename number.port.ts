import { createPortableModule } from "#portable/portable.js"

const port = createPortableModule({
	ts: { read: true, write: true },
	cpp: {
		preamble: "#include <cstdint>",
		namespace: "port",
	},
})

export class u16 extends port.primitive({
	format: "integral",
	ts: {
		declare: (params) => `type ${params.name} = number`,
		read: (params) => `data.getUint16(${params.offset}, ${params.littleEndian})`,
		write: (params) => `data.setUint16(${params.offset}, ${params.value}, ${params.littleEndian})`,
	},
	cpp: {
		declare: (params) => `using ${params.name} = uint16_t;`,
	},
}) {}

export class i16 extends port.primitive({
	format: "integral",
	ts: {
		declare: (params) => `type ${params.name} = number`,
		read: (params) => `data.getInt16(${params.offset}, ${params.littleEndian})`,
		write: (params) => `data.setInt16(${params.offset}, ${params.value}, ${params.littleEndian})`,
	},
	cpp: {
		declare: (params) => `using ${params.name} = int16_t;`,
	},
}) {}

export class u32 extends port.primitive({
	format: "integral",
	ts: {
		declare: (params) => `type ${params.name} = number`,
		read: (params) => `data.getUint32(${params.offset}, ${params.littleEndian})`,
		write: (params) => `data.setUint32(${params.offset}, ${params.value}, ${params.littleEndian})`,
	},
	cpp: {
		declare: (params) => `using ${params.name} = uint32_t;`,
	},
}) {}

export class i32 extends port.primitive({
	format: "integral",
	ts: {
		declare: (params) => `type ${params.name} = number`,
		read: (params) => `data.getInt32(${params.offset}, ${params.littleEndian})`,
		write: (params) => `data.setInt32(${params.offset}, ${params.value}, ${params.littleEndian})`,
	},
	cpp: {
		declare: (params) => `using ${params.name} = int32_t;`,
	},
}) {}

export class f32 extends port.primitive({
	format: "simple",
	ts: {
		declare: (params) => `type ${params.name} = number`,
		read: (params) => `data.getFloat32(${params.offset}, ${params.littleEndian})`,
		write: (params) => `data.setFloat32(${params.offset}, ${params.value}, ${params.littleEndian})`,
	},
	cpp: {
		declare: (params) => `using ${params.name} = float;`,
	},
}) {}
