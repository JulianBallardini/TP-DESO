package com.grupo30.capitalhumano.evaluaciones.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.grupo30.capitalhumano.evaluaciones.dao.ICompetenciaDAO;
import com.grupo30.capitalhumano.evaluaciones.dao.IFactorDAO;
import com.grupo30.capitalhumano.evaluaciones.dto.FactorDTO;
import com.grupo30.capitalhumano.evaluaciones.entity.Competencia;
import com.grupo30.capitalhumano.evaluaciones.entity.Factor;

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