cmake_minimum_required(VERSION 4.0.2)
project(crossface)

set(NODE_TYPES_PATH "" CACHE PATH "Path to @types/node package")
if (NOT NODE_TYPES_PATH)
  message(FATAL_ERROR "NODE_TYPES_PATH is not set. Please set it to the path of the @types/node package.")
endif()

set(COMMANDER_PATH "" CACHE PATH "Path to commander package")
if (NOT COMMANDER_PATH)
  message(FATAL_ERROR "COMMANDER_PATH is not set. Please set it to the path of the commander package.")
endif()

set(ESBUILD_PATH "" CACHE PATH "Path to esbuild directory")
if (NOT ESBUILD_PATH)
  message(FATAL_ERROR "ESBUILD_PATH is not set. Please set it to the path of the esbuild package.")
endif()

cmake_path(APPEND CURRENT_BINARY_DIR_LINK ${CMAKE_CURRENT_LIST_DIR} build/_current)

set(SHOULD_CREATE_CURRENT_BINARY_DIR_LINK TRUE)
if (IS_SYMLINK ${CURRENT_BINARY_DIR_LINK})
  file(READ_SYMLINK ${CURRENT_BINARY_DIR_LINK} CURRENT_BINARY_DIR)
  if ("${CURRENT_BINARY_DIR}" STREQUAL "${CMAKE_CURRENT_BINARY_DIR}")
    set(SHOULD_CREATE_CURRENT_BINARY_DIR_LINK FALSE)
  endif()
endif()

if (SHOULD_CREATE_CURRENT_BINARY_DIR_LINK)
  message(STATUS "Creating symlink: ${CURRENT_BINARY_DIR_LINK} -> ${CMAKE_CURRENT_BINARY_DIR}")
  file(CREATE_LINK ${CMAKE_CURRENT_BINARY_DIR} ${CURRENT_BINARY_DIR_LINK} SYMBOLIC)
endif()

cmake_path(APPEND THIRD_PARTY_DIR ${CMAKE_CURRENT_BINARY_DIR} third_party)

set(CMAKE_EXECUTABLE_SUFFIX .exe)

if (NOT EXISTS ${THIRD_PARTY_DIR})
  file(MAKE_DIRECTORY ${THIRD_PARTY_DIR})

  cmake_path(APPEND TYPES_DIR ${THIRD_PARTY_DIR} @types)
  file(MAKE_DIRECTORY ${TYPES_DIR})

  file(CREATE_LINK ${NODE_TYPES_PATH} ${TYPES_DIR}/node SYMBOLIC)
  file(CREATE_LINK ${ESBUILD_PATH} ${THIRD_PARTY_DIR}/esbuild SYMBOLIC)
  file(CREATE_LINK ${COMMANDER_PATH} ${THIRD_PARTY_DIR}/commander SYMBOLIC)
endif()

add_custom_target(bundle
  COMMENT "Bundle"

  WORKING_DIRECTORY ${CMAKE_CURRENT_LIST_DIR}

  COMMAND ${THIRD_PARTY_DIR}/esbuild/bin/esbuild
    --color=true
    --bundle
    --platform=node
    --outdir="${CMAKE_CURRENT_BINARY_DIR}"
    index.ts
)

add_custom_target(cli
  WORKING_DIRECTORY ${CMAKE_CURRENT_LIST_DIR}
  USES_TERMINAL

  COMMAND ${THIRD_PARTY_DIR}/esbuild/bin/esbuild
    # --color=true
    --bundle
    --platform=node
    --outdir="${CMAKE_CURRENT_BINARY_DIR}/cli"
    --metafile="${CMAKE_CURRENT_BINARY_DIR}/cli/meta.json"
    --watch
    cli/crossface.ts
    cli/crossface-exec-cpp-template.ts
    cli/crossface-exec-cpp.ts
)