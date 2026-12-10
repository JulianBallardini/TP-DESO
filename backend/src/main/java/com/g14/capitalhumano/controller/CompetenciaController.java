package com.g14.capitalhumano.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.g14.capitalhumano.dao.IFactorDAO;
import com.g14.capitalhumano.dto.CompetenciaDTO;
import com.g14.capitalhumano.dto.FactorDTO;
import com.g14.capitalhumano.entity.Factor;
import com.g14.capitalhumano.service.GestorCompetencias;
import com.g14.capitalhumano.service.GestorFactores;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class CompetenciaController {

	private final IFactorDAO factorDAO;
	private final GestorCompetencias gestorCompetencias;
	private final GestorFactores gestorFactores;

	@GetMapping("/competencias")
	public List<CompetenciaDTO> listarCompetencias(
		@RequestParam(required = false) String nombre) {

		return gestorCompetencias.buscarCompetencias(nombre);
	}

	@GetMapping("/competencias/{codigo}/factores")
	@Transactional(readOnly = true)
	public List<FactorDTO> listarFactoresPorCompetencia(
		@PathVariable String codigo) {

		return factorDAO.buscarPorCompetencia(codigo).stream()
			.map(this::mapFactor)
			.toList();
	}

	@GetMapping("/factores")
	@Transactional(readOnly = true)
	public List<FactorDTO> listarFactores(
		@RequestParam(required = false) String competencia,
		@RequestParam(required = false) String nombre) {

		return factorDAO.buscar(competencia, nombre).stream()
			.map(this::mapFactor)
			.toList();
	}

	@PostMapping("/competencias")
	public ResponseEntity<CompetenciaDTO> altaCompetencia(
		@RequestBody CompetenciaDTO competencia) {

		CompetenciaDTO creada = gestorCompetencias.altaCompetencia(competencia);
		return ResponseEntity.status(HttpStatus.CREATED).body(creada);
	}

	@PostMapping("/factores")
	public ResponseEntity<Void> altaFactor(@RequestBody FactorDTO factorDTO) {
		gestorFactores.altaFactor(factorDTO);
		return ResponseEntity.status(HttpStatus.CREATED).build();
	}

	private FactorDTO mapFactor(Factor f) {
		return FactorDTO.builder()
			.codigo(f.getCodigo())
			.nombre(f.getNombre())
			.descripcion(f.getDescripcion())
			.nroOrden(f.getNroOrden())
			.activo(f.getActivo())
			.nombreCompetencia(f.getCompetencia().getNombre())
			.build();
	}
}
