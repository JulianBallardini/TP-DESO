package com.g14.capitalhumano.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.g14.capitalhumano.dao.ICompetenciaDAO;
import com.g14.capitalhumano.dao.IFactorDAO;
import com.g14.capitalhumano.dto.FactorDTO;
import com.g14.capitalhumano.entity.Competencia;
import com.g14.capitalhumano.entity.Factor;

@ExtendWith(MockitoExtension.class)
class GestorFactoresTest {

    @Mock
    private IFactorDAO factorDAO;

    @Mock
    private ICompetenciaDAO competenciaDAO;

    @InjectMocks
    private GestorFactores gestorFactores;

    @Test
    void cu017_altaExitosaNormalizaCamposYGuardaFactorActivo() {
        // 1. Arrange (preparar datos y comportamiento de los mocks)
        Competencia competencia = competenciaActiva();
        when(competenciaDAO.findByCodigo("COMP01")).thenReturn(Optional.of(competencia));

        FactorDTO dto = factorValido();

        // 2. Act (ejecutar el método a probar)
        gestorFactores.altaFactor(dto);

        // 3. Assert (verificar lo que pasó)
        ArgumentCaptor<Factor> captor = ArgumentCaptor.forClass(Factor.class);
        verify(factorDAO).guardar(captor.capture());

        Factor guardado = captor.getValue();
        assertThat(guardado.getCodigo()).isEqualTo("FAC01");
        assertThat(guardado.getNombre()).isEqualTo("LIDERAZGO");
        assertThat(guardado.getActivo()).isTrue();
        assertThat(guardado.getCompetencia()).isSameAs(competencia);
    }

    @Test
    void cu017_rechazaSiNoExisteCompetencia() {
        // Arrange
        when(competenciaDAO.findByCodigo("COMP01")).thenReturn(Optional.empty());

        // Act & Assert
        assertThatThrownBy(() -> gestorFactores.altaFactor(factorValido()))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("COMP01");

        verify(factorDAO, never()).guardar(any());
    }

    @Test
    void cu017_rechazaDtoNulo() {
        assertThatThrownBy(() -> gestorFactores.altaFactor(null))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("El factor no puede ser nulo.");

        verifyNoInteractions(factorDAO, competenciaDAO);
    }

    @Test
    void cu017_rechazaCamposVaciosYAcumulaTodasLasOmisiones() {
        FactorDTO dto = FactorDTO.builder()
                .codigo("   ")
                .nombre(null)
                .descripcion("")
                .codigoCompetencia(" ")
                .nroOrden(0)
                .build();

        assertThatThrownBy(() -> gestorFactores.altaFactor(dto))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("El código no puede ser nulo o vacío.")
                .hasMessageContaining("El nombre no puede ser nulo o vacío.")
                .hasMessageContaining("La descripción no puede ser nulo o vacío.")
                .hasMessageContaining("El código de competencia no puede ser nulo o vacío.")
                .hasMessageContaining("El número de orden debe ser un entero positivo.");

        verifyNoInteractions(factorDAO, competenciaDAO);
    }

    @Test
    void cu017_rechazaCamposQueSuperanElLargoMaximo() {
        FactorDTO dto = FactorDTO.builder()
                .codigo("A".repeat(21))
                .nombre("B".repeat(101))
                .descripcion("C".repeat(256))
                .codigoCompetencia("D".repeat(21))
                .nroOrden(1)
                .build();

        assertThatThrownBy(() -> gestorFactores.altaFactor(dto))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("20 caracteres")
                .hasMessageContaining("100 caracteres")
                .hasMessageContaining("255 caracteres");

        verifyNoInteractions(factorDAO, competenciaDAO);
    }

    @Test
    void cu017_rechazaCodigoDuplicado() {
        when(competenciaDAO.findByCodigo("COMP01")).thenReturn(Optional.of(competenciaActiva()));
        when(factorDAO.existeFactorConCodigo("FAC01")).thenReturn(true);

        assertThatThrownBy(() -> gestorFactores.altaFactor(factorValido()))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("FAC01");

        verify(factorDAO, never()).guardar(any());
    }

    @Test
    void cu017_rechazaNombreDuplicado() {
        when(competenciaDAO.findByCodigo("COMP01")).thenReturn(Optional.of(competenciaActiva()));
        when(factorDAO.existeFactorConNombre("LIDERAZGO")).thenReturn(true);

        assertThatThrownBy(() -> gestorFactores.altaFactor(factorValido()))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("LIDERAZGO");

        verify(factorDAO, never()).guardar(any());
    }

    @Test
    void cu017_rechazaNroOrdenDuplicadoEnCompetencia() {
        when(competenciaDAO.findByCodigo("COMP01")).thenReturn(Optional.of(competenciaActiva()));
        when(factorDAO.existeNroOrdenEnCompetencia("COMP01", 1)).thenReturn(true);

        assertThatThrownBy(() -> gestorFactores.altaFactor(factorValido()))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("número de orden: 1");

        verify(factorDAO, never()).guardar(any());
    }

    // --- Helpers privados ---

    private FactorDTO factorValido() {
        return FactorDTO.builder()
                .codigo(" fac01 ")
                .nombre(" liderazgo ")
                .descripcion(" capacidad de guiar equipos ")
                .codigoCompetencia(" comp01 ")
                .nroOrden(1)
                .build();
    }

    private Competencia competenciaActiva() {
        Competencia c = new Competencia();
        c.setCodigo("COMP01");
        c.setNombre("GESTION");
        c.setDescripcion("COMPETENCIA DE GESTION");
        c.setActivo(true);
        return c;
    }
}