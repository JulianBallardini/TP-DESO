package com.g14.capitalhumano.service;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.g14.capitalhumano.dao.ICompetenciaDAO;
import com.g14.capitalhumano.dao.ICuestionarioDAO;
import com.g14.capitalhumano.dao.IPuestoDAO;
import com.g14.capitalhumano.dto.CaracteristicaPuestoDTO;
import com.g14.capitalhumano.dto.PuestoDTO;
import com.g14.capitalhumano.entity.CaracteristicaPuesto;
import com.g14.capitalhumano.entity.Competencia;
import com.g14.capitalhumano.entity.Cuestionario;
import com.g14.capitalhumano.entity.EstadoCuestionario;
import com.g14.capitalhumano.entity.Puesto;
import com.g14.capitalhumano.exception.PuestoDuplicadoException;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class GestorPuestos {

	private static final int MAX_CODIGO = 20;
	private static final int MAX_NOMBRE = 100;
	private static final int MAX_DESCRIPCION = 255;
	private static final int MAX_EMPRESA = 100;
	private static final double PONDERACION_MIN = 0.0;
	private static final double PONDERACION_MAX = 10.0;

	private final IPuestoDAO puestoDAO;
	private final ICuestionarioDAO cuestionarioDAO;
	private final ICompetenciaDAO competenciaDAO;

	@Transactional(readOnly = true)
	public List<PuestoDTO> buscarPuestos(String codigo, String nombre, String empresa) {
		boolean sinCodigo = codigo == null || codigo.isBlank();
		boolean sinNombre = nombre == null || nombre.isBlank();
		boolean sinEmpresa = empresa == null || empresa.isBlank();

		if (sinCodigo && sinNombre && sinEmpresa) {
			throw new IllegalArgumentException("Debe ingresar al menos un criterio de búsqueda.");
		}

		List<Puesto> puestos = puestoDAO.buscar(codigo, nombre, empresa);
		return puestos.stream()
			.map(this::mapearPuestoDTO)
			.toList();
	}

	/**
	 * Da de alta un nuevo puesto o función con sus competencias y ponderaciones mínimas (CU009).
	 */
	@Transactional
	public void altaPuesto(PuestoDTO puestoDTO) {
		if (puestoDTO == null) {
			throw new IllegalArgumentException("Faltan los datos del puesto");
		}

		String codigo = normalizarMayusculas(puestoDTO.getCodigo());
		String nombre = normalizarMayusculas(puestoDTO.getNombre());
		String descripcion = normalizarMayusculas(puestoDTO.getDescripcion());
		String empresa = normalizarMayusculas(puestoDTO.getEmpresa());
		List<CaracteristicaPuestoDTO> caracteristicasDTO = puestoDTO.getCaracteristicas();

		validarDatosPuesto(codigo, nombre, descripcion, empresa, caracteristicasDTO);
		validarCaracteristicas(caracteristicasDTO);
		validarUnicidadPuesto(codigo, nombre);

		Puesto nuevoPuesto = new Puesto();
		nuevoPuesto.setCodigo(codigo);
		nuevoPuesto.setNombre(nombre);
		nuevoPuesto.setDescripcion(descripcion);
		nuevoPuesto.setEmpresa(empresa);
		nuevoPuesto.setActivo(true);
		nuevoPuesto.setCaracteristicas(armarCaracteristicas(nuevoPuesto, caracteristicasDTO));

		puestoDAO.guardar(nuevoPuesto);
	}

	public void modificarPuesto(PuestoDTO puesto) {
		throw new UnsupportedOperationException("Método pendiente de implementación.");
	}

	public void bajaPuesto(int id) {
		throw new UnsupportedOperationException("Método pendiente de implementación.");
	}

	public boolean validarPuestoEnUso(int id) {
		throw new UnsupportedOperationException("Método pendiente de implementación.");
	}

	private PuestoDTO mapearPuestoDTO(Puesto puesto) {
		List<Cuestionario> cuestionarios = cuestionarioDAO.listarPorPuestoYEvaluacion(
			puesto.getPuestoId(),
			null
		);

		int cantidadCandidatos = cuestionarios.size();
		int evaluacionesCompletas = (int) cuestionarios.stream()
			.filter(c -> c.getEstado() == EstadoCuestionario.COMPLETO)
			.count();

		List<CaracteristicaPuestoDTO> caracteristicas = puesto.getCaracteristicas().stream()
			.map(cp -> CaracteristicaPuestoDTO.builder()
				.codigoCompetencia(cp.getCompetencia().getCodigo())
				.nombreCompetencia(cp.getCompetencia().getNombre())
				.ponderacionMinima(cp.getPonderacionMinima())
				.build())
			.toList();

		return PuestoDTO.builder()
			.puestoId(puesto.getPuestoId())
			.codigo(puesto.getCodigo())
			.nombre(puesto.getNombre())
			.descripcion(puesto.getDescripcion())
			.empresa(puesto.getEmpresa())
			.activo(puesto.getActivo())
			.caracteristicas(caracteristicas)
			.cantidadCandidatos(cantidadCandidatos)
			.evaluacionesCompletas(evaluacionesCompletas)
			.build();
	}

	private String normalizarMayusculas(String valor) {
		return valor == null ? null : valor.strip().toUpperCase(Locale.ROOT);
	}

	private void validarDatosPuesto(
			String codigo,
			String nombre,
			String descripcion,
			String empresa,
			List<CaracteristicaPuestoDTO> caracteristicas) {
		List<String> errores = new ArrayList<>();
		validarTexto(codigo, "Código", MAX_CODIGO, errores);
		validarTexto(nombre, "Nombre del puesto", MAX_NOMBRE, errores);
		validarTexto(descripcion, "Descripción", MAX_DESCRIPCION, errores);
		validarTexto(empresa, "Empresa", MAX_EMPRESA, errores);

		if (caracteristicas == null || caracteristicas.isEmpty()) {
			errores.add("Falta completar Características del puesto");
		} else {
			for (int i = 0; i < caracteristicas.size(); i++) {
				CaracteristicaPuestoDTO caracteristica = caracteristicas.get(i);
				String sufijo = " de la característica " + (i + 1);
				String codigoComp = caracteristica == null
					? null
					: normalizarMayusculas(caracteristica.getCodigoCompetencia());
				validarTexto(codigoComp, "Código de competencia" + sufijo, MAX_CODIGO, errores);
				if (caracteristica == null || caracteristica.getPonderacionMinima() == null) {
					errores.add("Falta completar Ponderación" + sufijo);
				}
			}
		}

		if (!errores.isEmpty()) {
			throw new IllegalArgumentException(String.join(". ", errores));
		}
	}

	private void validarTexto(String valor, String campo, int maximo, List<String> errores) {
		if (valor == null || valor.isBlank()) {
			errores.add("Falta completar " + campo);
		} else if (valor.length() > maximo) {
			errores.add(campo + " admite hasta " + maximo + " caracteres");
		}
	}

	private void validarCaracteristicas(List<CaracteristicaPuestoDTO> caracteristicas) {
		Set<String> competenciasVistas = new HashSet<>();
		for (CaracteristicaPuestoDTO caracteristica : caracteristicas) {
			String codigoComp = normalizarMayusculas(caracteristica.getCodigoCompetencia());
			if (!competenciasVistas.add(codigoComp)) {
				throw new IllegalArgumentException(
					"La competencia " + codigoComp + " está repetida en el puesto"
				);
			}

			double ponderacion = caracteristica.getPonderacionMinima();
			if (!Double.isFinite(ponderacion)
					|| ponderacion < PONDERACION_MIN
					|| ponderacion > PONDERACION_MAX) {
				throw new IllegalArgumentException(
					"Las ponderaciones deben ser valores entre 0 y 10"
				);
			}
		}
	}

	private void validarUnicidadPuesto(String codigo, String nombre) {
		boolean existeCodigo = puestoDAO.existePorCodigo(codigo);
		boolean existeNombre = puestoDAO.existePorNombre(nombre);

		if (existeCodigo && existeNombre) {
			throw new PuestoDuplicadoException(
				"ambos",
				"Ya existen un puesto con el código " + codigo + " y un puesto con el nombre " + nombre
			);
		}
		if (existeCodigo) {
			throw new PuestoDuplicadoException(
				"codigo",
				"Ya existe un puesto con el código " + codigo
			);
		}
		if (existeNombre) {
			throw new PuestoDuplicadoException(
				"nombre",
				"Ya existe un puesto con el nombre " + nombre
			);
		}
	}

	private List<CaracteristicaPuesto> armarCaracteristicas(
			Puesto puesto,
			List<CaracteristicaPuestoDTO> caracteristicasDTO) {
		List<CaracteristicaPuesto> caracteristicas = new ArrayList<>();
		for (CaracteristicaPuestoDTO carDTO : caracteristicasDTO) {
			String codigoComp = normalizarMayusculas(carDTO.getCodigoCompetencia());
			Competencia competencia = competenciaDAO.findByCodigo(codigoComp)
				.orElseThrow(() -> new IllegalArgumentException(
					"No existe la competencia con código " + codigoComp
				));
			if (!Boolean.TRUE.equals(competencia.getActivo())) {
				throw new IllegalArgumentException(
					"La competencia con código " + codigoComp + " está inactiva"
				);
			}

			caracteristicas.add(new CaracteristicaPuesto(
				null,
				carDTO.getPonderacionMinima(),
				puesto,
				competencia
			));
		}
		return caracteristicas;
	}
}
