package com.g14.capitalhumano.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.g14.capitalhumano.dto.CandidatoOrdenMeritoDTO;
import com.g14.capitalhumano.dto.EvaluacionDTO;
import com.g14.capitalhumano.dto.PuestoDTO;
import com.g14.capitalhumano.service.GestorPuestos;
import com.g14.capitalhumano.service.GestorReportes;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/reportes")
@RequiredArgsConstructor
public class ReporteController {

	private final GestorPuestos gestorPuestos;
	private final GestorReportes gestorReportes;

	@GetMapping("/puestos")
	public ResponseEntity<List<PuestoDTO>> buscarPuestos(
			@RequestParam(required = false) String codigo,
			@RequestParam(required = false) String nombre,
			@RequestParam(required = false) String empresa) {
		try {
			return ResponseEntity.ok(gestorPuestos.buscarPuestos(codigo, nombre, empresa));
		} catch (IllegalArgumentException ex) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, ex.getMessage(), ex);
		}
	}

	@GetMapping("/puestos/{idPuesto}/evaluaciones")
	public ResponseEntity<List<EvaluacionDTO>> listarEvaluaciones(@PathVariable Integer idPuesto) {
		try {
			return ResponseEntity.ok(gestorReportes.listarEvaluaciones(idPuesto));
		} catch (IllegalArgumentException ex) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, ex.getMessage(), ex);
		}
	}

	@GetMapping("/puestos/{idPuesto}/orden-merito")
	public ResponseEntity<List<CandidatoOrdenMeritoDTO>> generarOrdenMerito(
			@PathVariable Integer idPuesto,
			@RequestParam(required = false) List<Integer> evaluacionIds) {
		try {
			return ResponseEntity.ok(gestorReportes.generarOrdenMerito(idPuesto, evaluacionIds));
		} catch (IllegalArgumentException ex) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, ex.getMessage(), ex);
		}
	}
}
