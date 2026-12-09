package com.g14.capitalhumano.service.estado;

import com.g14.capitalhumano.entity.Cuestionario;
import com.g14.capitalhumano.service.GestorCuestionario;

/** Todavía no se inició: pasa a EN_PROCESO. */
public class ActivoState implements EstadoCuestionarioState {

    @Override
    public int iniciar(GestorCuestionario gestor, Cuestionario cuestionario) {
        return gestor.comenzar(cuestionario);
    }
}
