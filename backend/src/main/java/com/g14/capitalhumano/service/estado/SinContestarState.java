package com.g14.capitalhumano.service.estado;

import com.g14.capitalhumano.entity.Cuestionario;
import com.g14.capitalhumano.exception.PlazoInicioVencidoException;
import com.g14.capitalhumano.service.GestorCuestionario;

/** Venció el plazo para iniciarlo. */
public class SinContestarState implements EstadoCuestionarioState {

    @Override
    public int iniciar(GestorCuestionario gestor, Cuestionario cuestionario) {
        throw new PlazoInicioVencidoException();
    }
}
