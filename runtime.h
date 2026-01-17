#pragma once

#include <cstdint>

namespace port {
//

struct String {
	uint32_t offset;
	uint32_t length;

	String(String const &) = delete;
};

template <class T>
struct Array {
	uint32_t offset;
	uint32_t count;

	Array(Array const &) = delete;
};

//
}  // namespace port