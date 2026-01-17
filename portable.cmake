cli_port_gen(
	COMMENT_PREFIX [portable]
	DIRECTORY ${CMAKE_CURRENT_LIST_DIR}
	OUTPUT_VARIABLE PORT_OUTPUTS
)

add_custom_target(portable_port_gen DEPENDS ${PORT_OUTPUTS})