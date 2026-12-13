package com.g14.capitalhumano.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.g14.capitalhumano.dao.ICompetenciaDAO;
import com.g14.capitalhumano.dto.CompetenciaDTO;
import com.g14.capitalhumano.entity.Competencia;
import com.g14.capitalhumano.exception.CompetenciaDuplicadaException;

@ExtendWith(MockitoExtension.class)
class GestorCompetenciasTest {

    @Mock
    private ICompetenciaDAO competenciaDAO;

    @InjectMocks
    private GestorCompetencias gestor;

    @Test
    void buscarCompetencias_devuelveResultadosMapeados() {
        Competencia comp = new Competencia("LIDER", "LIDERAZGO", "CAPACIDAD DE LIDERAZGO", true, new ArrayList<>());
        when(competenciaDAO.buscar("lider")).thenReturn(List.of(comp));

        List<CompetenciaDTO> resultado = gestor.buscarCompetencias("  lider  ");

        assertThat(resultado).singleElement().satisfies(dto -> {
            assertThat(dto.getCodigo()).isEqualTo("LIDER");
            assertThat(dto.getNombre()).isEqualTo("LIDERAZGO");
            assertThat(dto.getDescripcion()).isEqualTo("CAPACIDAD DE LIDERAZGO");
            assertThat(dto.getActivo()).isTrue();
        });
    }

    @Test
    void buscarCompetencias_conNullOBlank_delegaConNullYDevuelveTodas() {
        Competencia comp = new Competencia("LIDER", "LIDERAZGO", "DESC", true, new ArrayList<>());
        when(competenciaDAO.buscar(null)).thenReturn(List.of(comp));

        assertThat(gestor.buscarCompetencias(null)).hasSize(1);
        assertThat(gestor.buscarCompetencias("   ")).hasSize(1);
        verify(competenciaDAO, org.mockito.Mockito.times(2)).buscar(null);
    }

    @Test
    void altaCompetencia_normalizaCamposAMayusculasYDevuelveDTO() {
        CompetenciaDTO dto = CompetenciaDTO.builder()
                .codigo("  comp_01 ")
                .nombre("  trabajo en equipo ")
                .descripcion("  Colaboración efectiva  ")
                .activo(null)
                .build();

        CompetenciaDTO creada = gestor.altaCompetencia(dto);

        ArgumentCaptor<Competencia> captor = ArgumentCaptor.forClass(Competencia.class);
        verify(competenciaDAO).guardar(captor.capture());
        Competencia guardada = captor.getValue();
        assertThat(guardada.getCodigo()).isEqualTo("COMP_01");
        assertThat(guardada.getNombre()).isEqualTo("TRABAJO EN EQUIPO");
        assertThat(guardada.getDescripcion()).isEqualTo("COLABORACIÓN EFECTIVA");
        assertThat(guardada.getActivo()).isTrue();
        assertThat(guardada.getFactores()).isNotNull().isEmpty();

        assertThat(creada.getCodigo()).isEqualTo("COMP_01");
        assertThat(creada.getNombre()).isEqualTo("TRABAJO EN EQUIPO");
        assertThat(creada.getDescripcion()).isEqualTo("COLABORACIÓN EFECTIVA");
        assertThat(creada.getActivo()).isTrue();
    }

    @Test
    void altaCompetencia_acumulaErroresConCamposNulosOVacios() {
        CompetenciaDTO dto = new CompetenciaDTO(null, "   ", "", null);

        assertThatThrownBy(() -> gestor.altaCompetencia(dto))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContainingAll("código", "nombre", "descripción");
        verifyNoInteractions(competenciaDAO);
    }

    @Test
    void altaCompetencia_rechazaExcesoDeLongitud() {
        CompetenciaDTO dto = CompetenciaDTO.builder()
                .codigo("C".repeat(21))
                .nombre("N".repeat(101))
                .descripcion("D".repeat(256))
                .build();

        assertThatThrownBy(() -> gestor.altaCompetencia(dto))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContainingAll("20", "100", "255");
        verifyNoInteractions(competenciaDAO);
    }

    @Test
    void altaCompetencia_rechazaCodigoDuplicado() {
        CompetenciaDTO dto = new CompetenciaDTO("C01", "COMUNICACION", "Descripción", true);
        when(competenciaDAO.existePorCodigo("C01")).thenReturn(true);
        when(competenciaDAO.existePorNombre("COMUNICACION")).thenReturn(false);

        assertThatThrownBy(() -> gestor.altaCompetencia(dto))
                .isInstanceOf(CompetenciaDuplicadaException.class)
                .satisfies(ex -> assertThat(((CompetenciaDuplicadaException) ex).getCampo()).isEqualTo("codigo"));
        verify(competenciaDAO, never()).guardar(any());
    }

    @Test
    void altaCompetencia_rechazaNombreDuplicado() {
        CompetenciaDTO dto = new CompetenciaDTO("C02", "COMUNICACION", "Descripción", true);
        when(competenciaDAO.existePorCodigo("C02")).thenReturn(false);
        when(competenciaDAO.existePorNombre("COMUNICACION")).thenReturn(true);

        assertThatThrownBy(() -> gestor.altaCompetencia(dto))
                .isInstanceOf(CompetenciaDuplicadaException.class)
                .satisfies(ex -> assertThat(((CompetenciaDuplicadaException) ex).getCampo()).isEqualTo("nombre"));
        verify(competenciaDAO, never()).guardar(any());
    }

    @Test
    void altaCompetencia_rechazaCodigoYNombreDuplicadosSimultaneamente() {
        CompetenciaDTO dto = new CompetenciaDTO("C01", "COMUNICACION", "Descripción", true);
        when(competenciaDAO.existePorCodigo("C01")).thenReturn(true);
        when(competenciaDAO.existePorNombre("COMUNICACION")).thenReturn(true);

        assertThatThrownBy(() -> gestor.altaCompetencia(dto))
                .isInstanceOf(CompetenciaDuplicadaException.class)
                .satisfies(ex -> assertThat(((CompetenciaDuplicadaException) ex).getCampo())
                        .isEqualTo("codigo y nombre"));
        verify(competenciaDAO, never()).guardar(any());
    }

    @Test
    void modificarCompetencia_actualizaNombreYDescripcionEnMayusculas() {
        Competencia existente = new Competencia("C01", "ANTERIOR", "DESC ANTERIOR", true, new ArrayList<>());
        when(competenciaDAO.findByCodigo("C01")).thenReturn(Optional.of(existente));
        when(competenciaDAO.existePorNombreExcluyendoCodigo("NUEVO NOMBRE", "C01")).thenReturn(false);

        gestor.modificarCompetencia(new CompetenciaDTO(" c01 ", " nuevo nombre ", " Nueva desc ", true));

        assertThat(existente.getNombre()).isEqualTo("NUEVO NOMBRE");
        assertThat(existente.getDescripcion()).isEqualTo("NUEVA DESC");
        verify(competenciaDAO).actualizar(existente);
    }

    @Test
    void modificarCompetencia_rechazaInexistente() {
        when(competenciaDAO.findByCodigo("C99")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> gestor.modificarCompetencia(
                new CompetenciaDTO("C99", "NOMBRE", "Desc", true)))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("C99");
        verify(competenciaDAO, never()).actualizar(any());
    }

    @Test
    void modificarCompetencia_rechazaNombreDuplicadoEnOtraCompetencia() {
        Competencia existente = new Competencia("C01", "ANTERIOR", "DESC", true, new ArrayList<>());
        when(competenciaDAO.findByCodigo("C01")).thenReturn(Optional.of(existente));
        when(competenciaDAO.existePorNombreExcluyendoCodigo("OTRA", "C01")).thenReturn(true);

        assertThatThrownBy(() -> gestor.modificarCompetencia(
                new CompetenciaDTO("C01", "OTRA", "Desc", true)))
                .isInstanceOf(CompetenciaDuplicadaException.class);
        verify(competenciaDAO, never()).actualizar(any());
    }

    @Test
    void bajaCompetencia_eliminaLogicamenteCuandoNoEstaEnUso() {
        Competencia existente = new Competencia("C01", "NOMBRE", "DESC", true, new ArrayList<>());
        when(competenciaDAO.findByCodigo("C01")).thenReturn(Optional.of(existente));
        when(competenciaDAO.validarEnUso("C01")).thenReturn(false);

        gestor.bajaCompetencia(" c01 ");

        verify(competenciaDAO).eliminarLogico("C01");
    }

    @Test
    void bajaCompetencia_rechazaSiEstaEnUso() {
        Competencia existente = new Competencia("C01", "NOMBRE", "DESC", true, new ArrayList<>());
        when(competenciaDAO.findByCodigo("C01")).thenReturn(Optional.of(existente));
        when(competenciaDAO.validarEnUso("C01")).thenReturn(true);

        assertThatThrownBy(() -> gestor.bajaCompetencia("C01"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("en uso");
        verify(competenciaDAO, never()).eliminarLogico(any());
    }

    @Test
    void bajaCompetencia_rechazaInexistente() {
        when(competenciaDAO.findByCodigo("C99")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> gestor.bajaCompetencia("C99"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("C99");
        verify(competenciaDAO, never()).eliminarLogico(any());
    }

    @Test
    void validarCompetenciaEnUso_devuelveEstadoSegunDAO() {
        Competencia existente = new Competencia("C01", "NOMBRE", "DESC", true, new ArrayList<>());
        when(competenciaDAO.findByCodigo("C01")).thenReturn(Optional.of(existente));
        when(competenciaDAO.validarEnUso("C01")).thenReturn(true, false);

        assertThat(gestor.validarCompetenciaEnUso(" c01 ")).isTrue();
        assertThat(gestor.validarCompetenciaEnUso("C01")).isFalse();
    }

    @Test
    void validarCompetenciaEnUso_rechazaInexistente() {
        when(competenciaDAO.findByCodigo("C99")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> gestor.validarCompetenciaEnUso("C99"))
                .isInstanceOf(IllegalArgumentException.class);
    }
}
