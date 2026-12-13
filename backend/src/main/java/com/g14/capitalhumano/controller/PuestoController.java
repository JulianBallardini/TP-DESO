package com.g14.capitalhumano.controller;

import java.util.List;
import java.util.Locale;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.g14.capitalhumano.dto.PuestoDTO;
import com.g14.capitalhumano.service.GestorPuestos;

import lombok.RequiredArgsConstructor;


@RestController
@RequestMapping("/api/puestos")
@RequiredArgsConstructor
public class PuestoController {

	private final GestorPuestos gestorPuestos;

	@GetMapping
	public List<PuestoDTO> buscarPuestos(
		@RequestParam(required = false) String codigo,
		@RequestParam(required = false) String nombre,
		@RequestParam(required = false) String empresa) {

		return gestorPuestos.buscarPuestos(codigo, nombre, empresa);
	}

	@PostMapping
	public ResponseEntity<Map<String, Object>> altaPuesto(
		@RequestBody PuestoDTO puestoDTO) {

		gestorPuestos.altaPuesto(puestoDTO);

		String nombrePuesto = puestoDTO.getNombre() != null
			? puestoDTO.getNombre().strip().toUpperCase(Locale.ROOT)
			: "";

		return ResponseEntity
			.status(HttpStatus.CREATED)
			.body(Map.of(
				"mensaje",
				"El puesto " + nombrePuesto + " se ha creado correctamente ¿Desea cargar otro?"
			));
	}
}
