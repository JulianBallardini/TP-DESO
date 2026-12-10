package com.g14.capitalhumano.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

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

@ExtendWith(MockitoExtension.class)
class GestorPuestosTest {

	@Mock
	private IPuestoDAO puestoDAO;

	@Mock
	private ICuestionarioDAO cuestionarioDAO;

	@Mock
	private ICompetenciaDAO competenciaDAO;

	@InjectMocks
	private GestorPuestos gestorPuestos;

	@Test
	void buscarPuestos_sinCriterios_lanzaExcepcion() {
		assertThatThrownBy(() -> gestorPuestos.buscarPuestos(" ", null, ""))
			.isInstanceOf(IllegalArgumentException.class)
			.hasMessageContaining("al menos un criterio");
	}

	@Test
	void buscarPuestos_conResultados_calculaCandidatosYCompletas() {
		Competencia comp = new Competencia("LID", "LIDERAZGO", "Desc", true, List.of());
		Puesto puesto = new Puesto(10, "P001", "ANALISTA DE DATOS", "Desc", "GRINGOTTS", true, List.of());
		CaracteristicaPuesto car = new CaracteristicaPuesto(1, 7.0, puesto, comp);
		puesto.setCaracteristicas(List.of(car));

		Cuestionario c1 = Cuestionario.builder().idCuestionario(1).estado(EstadoCuestionario.COMPLETO).build();
		Cuestionario c2 = Cuestionario.builder().idCuestionario(2).estado(EstadoCuestionario.INCOMPLETO).build();
		Cuestionario c3 = Cuestionario.builder().idCuestionario(3).estado(EstadoCuestionario.COMPLETO).build();

		when(puestoDAO.buscar(null, "ANALISTA", null)).thenReturn(List.of(puesto));
		when(cuestionarioDAO.listarPorPuestoYEvaluacion(10, null)).thenReturn(List.of(c1, c2, c3));

		List<PuestoDTO> resultado = gestorPuestos.buscarPuestos(null, "ANALISTA", null);

		assertThat(resultado).hasSize(1);
		PuestoDTO dto = resultado.getFirst();
		assertThat(dto.getPuestoId()).isEqualTo(10);
		assertThat(dto.getCodigo()).isEqualTo("P001");
		assertThat(dto.getCantidadCandidatos()).isEqualTo(3);
		assertThat(dto.getEvaluacionesCompletas()).isEqualTo(2);
		assertThat(dto.getCaracteristicas()).hasSize(1);
	}

	@Test
	void cu008_busquedaConCriteriosSinCoincidenciasDevuelveListaVacia() {
		when(puestoDAO.buscar("P999", null, "EMPRESA")).thenReturn(List.of());

		assertThat(gestorPuestos.buscarPuestos("P999", null, "EMPRESA")).isEmpty();
		verifyNoInteractions(cuestionarioDAO);
	}

	@Test
	void cu009_altaPuestoValidoNormalizaAMayusculasYGuardaCaracteristicas() {
		Competencia comp1 = new Competencia("COMP001", "GESTION", "Desc", true, List.of());
		Competencia comp2 = new Competencia("COMP002", "LEALTAD", "Desc", true, List.of());
		when(competenciaDAO.findByCodigo("COMP001")).thenReturn(Optional.of(comp1));
		when(competenciaDAO.findByCodigo("COMP002")).thenReturn(Optional.of(comp2));

		PuestoDTO dto = PuestoDTO.builder()
			.codigo(" p002 ")
			.nombre(" desarrollador backend ")
			.descripcion(" desarrollo de servicios rest ")
			.empresa(" gringotts ")
			.caracteristicas(List.of(
				CaracteristicaPuestoDTO.builder().codigoCompetencia(" comp001 ").ponderacionMinima(0.0).build(),
				CaracteristicaPuestoDTO.builder().codigoCompetencia("comp002").ponderacionMinima(10.0).build()
			))
			.build();

		gestorPuestos.altaPuesto(dto);

		ArgumentCaptor<Puesto> captor = ArgumentCaptor.forClass(Puesto.class);
		verify(puestoDAO).guardar(captor.capture());
		Puesto guardado = captor.getValue();
		assertThat(guardado.getPuestoId()).isNull();
		assertThat(guardado.getCodigo()).isEqualTo("P002");
		assertThat(guardado.getNombre()).isEqualTo("DESARROLLADOR BACKEND");
		assertThat(guardado.getDescripcion()).isEqualTo("DESARROLLO DE SERVICIOS REST");
		assertThat(guardado.getEmpresa()).isEqualTo("GRINGOTTS");
		assertThat(guardado.getActivo()).isTrue();
		assertThat(guardado.getCaracteristicas()).hasSize(2);
		assertThat(guardado.getCaracteristicas()).extracting(c -> c.getCompetencia().getCodigo())
			.containsExactly("COMP001", "COMP002");
		assertThat(guardado.getCaracteristicas()).extracting(CaracteristicaPuesto::getPonderacionMinima)
			.containsExactly(0.0, 10.0);
		assertThat(guardado.getCaracteristicas()).allSatisfy(c ->
			assertThat(c.getPuesto()).isSameAs(guardado));
	}

	@Test
	void cu009_aceptaLongitudesMaximasDeTodosLosCampos() {
		String codComp = "C".repeat(20);
		Competencia comp = new Competencia(codComp, "COMP", "Desc", true, List.of());
		when(competenciaDAO.findByCodigo(codComp)).thenReturn(Optional.of(comp));

		PuestoDTO dto = PuestoDTO.builder()
			.codigo("P".repeat(20))
			.nombre("N".repeat(100))
			.descripcion("D".repeat(255))
			.empresa("E".repeat(100))
			.caracteristicas(List.of(
				CaracteristicaPuestoDTO.builder().codigoCompetencia(codComp).ponderacionMinima(5.5).build()
			))
			.build();

		gestorPuestos.altaPuesto(dto);

		ArgumentCaptor<Puesto> captor = ArgumentCaptor.forClass(Puesto.class);
		verify(puestoDAO).guardar(captor.capture());
		assertThat(captor.getValue().getCodigo()).hasSize(20);
		assertThat(captor.getValue().getNombre()).hasSize(100);
		assertThat(captor.getValue().getDescripcion()).hasSize(255);
		assertThat(captor.getValue().getEmpresa()).hasSize(100);
	}

	@ParameterizedTest
	@CsvSource({
		"codigo, Código, 20",
		"nombre, Nombre del puesto, 100",
		"descripcion, Descripción, 255",
		"empresa, Empresa, 100",
		"competencia, Código de competencia de la característica 1, 20"
	})
	void cu009_rechazaUnCaracterPorEncimaDelMaximo(String campo, String etiqueta, int maximo) {
		PuestoDTO dto = solicitudValida();
		String valor = "X".repeat(maximo + 1);
		switch (campo) {
			case "codigo" -> dto.setCodigo(valor);
			case "nombre" -> dto.setNombre(valor);
			case "descripcion" -> dto.setDescripcion(valor);
			case "empresa" -> dto.setEmpresa(valor);
			case "competencia" -> dto.setCaracteristicas(List.of(
				CaracteristicaPuestoDTO.builder().codigoCompetencia(valor).ponderacionMinima(7.0).build()
			));
			default -> throw new AssertionError("Campo desconocido");
		}

		assertThatThrownBy(() -> gestorPuestos.altaPuesto(dto))
			.isInstanceOf(IllegalArgumentException.class)
			.hasMessageContaining(etiqueta + " admite hasta " + maximo);
		verifyNoInteractions(puestoDAO, competenciaDAO);
	}

	@Test
	void cu009_informaTodasLasOmisionesSimultaneamenteSinConsultarRepositorio() {
		PuestoDTO dto = PuestoDTO.builder()
			.codigo(" ")
			.nombre(null)
			.descripcion("")
			.empresa("  ")
			.caracteristicas(List.of(
				CaracteristicaPuestoDTO.builder().codigoCompetencia(" ").ponderacionMinima(null).build()
			))
			.build();

		assertThatThrownBy(() -> gestorPuestos.altaPuesto(dto))
			.isInstanceOf(IllegalArgumentException.class)
			.hasMessageContainingAll(
				"Código",
				"Nombre del puesto",
				"Descripción",
				"Empresa",
				"Código de competencia de la característica 1",
				"Ponderación de la característica 1"
			);
		verifyNoInteractions(puestoDAO, competenciaDAO);
	}

	@Test
	void cu009_rechazaPuestoSinCaracteristicas() {
		PuestoDTO dto = solicitudValida();
		dto.setCaracteristicas(List.of());

		assertThatThrownBy(() -> gestorPuestos.altaPuesto(dto))
			.isInstanceOf(IllegalArgumentException.class)
			.hasMessageContaining("Características del puesto");
		verifyNoInteractions(puestoDAO, competenciaDAO);
	}

	@Test
	void cu009_rechazaCompetenciaRepetidaEnElMismoPuesto() {
		PuestoDTO dto = solicitudValida();
		dto.setCaracteristicas(List.of(
			CaracteristicaPuestoDTO.builder().codigoCompetencia("COMP001").ponderacionMinima(7.0).build(),
			CaracteristicaPuestoDTO.builder().codigoCompetencia(" comp001 ").ponderacionMinima(8.0).build()
		));

		assertThatThrownBy(() -> gestorPuestos.altaPuesto(dto))
			.isInstanceOf(IllegalArgumentException.class)
			.hasMessageContaining("está repetida");
		verifyNoInteractions(puestoDAO, competenciaDAO);
	}

	@ParameterizedTest
	@ValueSource(doubles = {-0.01, 10.01, Double.NaN, Double.POSITIVE_INFINITY})
	void cu009_rechazaPonderacionFueraDeRango(double ponderacionInvalida) {
		PuestoDTO dto = solicitudValida();
		dto.setCaracteristicas(List.of(
			CaracteristicaPuestoDTO.builder().codigoCompetencia("COMP001").ponderacionMinima(ponderacionInvalida).build()
		));

		assertThatThrownBy(() -> gestorPuestos.altaPuesto(dto))
			.isInstanceOf(IllegalArgumentException.class)
			.hasMessageContaining("entre 0 y 10");
		verifyNoInteractions(puestoDAO, competenciaDAO);
	}

	@ParameterizedTest
	@CsvSource({
		"true, false, codigo",
		"false, true, nombre",
		"true, true, ambos"
	})
	void cu009_rechazaCodigoYNombreDuplicados(boolean existeCodigo, boolean existeNombre, String campoEsperado) {
		when(puestoDAO.existePorCodigo("P002")).thenReturn(existeCodigo);
		when(puestoDAO.existePorNombre("ANALISTA FUNCIONAL")).thenReturn(existeNombre);

		assertThatThrownBy(() -> gestorPuestos.altaPuesto(solicitudValida()))
			.isInstanceOf(PuestoDuplicadoException.class)
			.satisfies(ex -> assertThat(((PuestoDuplicadoException) ex).getCampo()).isEqualTo(campoEsperado));
		verify(puestoDAO, never()).guardar(any());
		verifyNoInteractions(competenciaDAO);
	}

	@Test
	void cu009_rechazaCompetenciaInexistenteOInactiva() {
		when(competenciaDAO.findByCodigo("COMP001")).thenReturn(Optional.empty());

		assertThatThrownBy(() -> gestorPuestos.altaPuesto(solicitudValida()))
			.isInstanceOf(IllegalArgumentException.class)
			.hasMessageContaining("No existe la competencia");
		verify(puestoDAO, never()).guardar(any());
	}

	@Test
	void metodosPendientes_arrojanUnsupportedOperationException() {
		assertThatThrownBy(() -> gestorPuestos.modificarPuesto(new PuestoDTO()))
			.isInstanceOf(UnsupportedOperationException.class);
		assertThatThrownBy(() -> gestorPuestos.bajaPuesto(1))
			.isInstanceOf(UnsupportedOperationException.class);
		assertThatThrownBy(() -> gestorPuestos.validarPuestoEnUso(1))
			.isInstanceOf(UnsupportedOperationException.class);
	}

	private PuestoDTO solicitudValida() {
		return PuestoDTO.builder()
			.codigo("P002")
			.nombre("ANALISTA FUNCIONAL")
			.descripcion("RELEVAMIENTO Y ANALISIS")
			.empresa("ACME")
			.caracteristicas(List.of(
				CaracteristicaPuestoDTO.builder().codigoCompetencia("COMP001").ponderacionMinima(7.0).build()
			))
			.build();
	}
}
