package com.g14.capitalhumano.service.estado;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.Test;

import com.g14.capitalhumano.entity.Cuestionario;
import com.g14.capitalhumano.entity.EstadoCuestionario;
import com.g14.capitalhumano.exception.PlazoInicioVencidoException;
import com.g14.capitalhumano.service.GestorCuestionario;

class EstadoCuestionarioStateTest {

    private final GestorCuestionario gestor = mock(GestorCuestionario.class);
    private final Cuestionario cuestionario = new Cuestionario();

    @Test
    void cadaEstadoTieneSuClaseState() {
        assertInstanceOf(ActivoState.class, EstadoCuestionarioState.de(EstadoCuestionario.ACTIVO));
        assertInstanceOf(EnProcesoState.class, EstadoCuestionarioState.de(EstadoCuestionario.EN_PROCESO));
        assertInstanceOf(CompletoState.class, EstadoCuestionarioState.de(EstadoCuestionario.COMPLETO));
        assertInstanceOf(IncompletoState.class, EstadoCuestionarioState.de(EstadoCuestionario.INCOMPLETO));
        assertInstanceOf(SinContestarState.class, EstadoCuestionarioState.de(EstadoCuestionario.SIN_CONTESTAR));
    }

    @Test
    void activoComienzaElCuestionario() {
        when(gestor.comenzar(cuestionario)).thenReturn(1);

        assertEquals(1, new ActivoState().iniciar(gestor, cuestionario));
    }

    @Test
    void enProcesoRetomaElCuestionario() {
        when(gestor.retomar(cuestionario)).thenReturn(2);

        assertEquals(2, new EnProcesoState().iniciar(gestor, cuestionario));
    }

    @Test
    void completoIncompletoYSinContestarNoSePuedenIniciar() {
        assertThrows(IllegalStateException.class, () -> new CompletoState().iniciar(gestor, cuestionario));
        assertThrows(IllegalStateException.class, () -> new IncompletoState().iniciar(gestor, cuestionario));
        assertThrows(PlazoInicioVencidoException.class, () -> new SinContestarState().iniciar(gestor, cuestionario));
    }
}
