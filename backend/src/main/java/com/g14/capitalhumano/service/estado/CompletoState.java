package com.g14.capitalhumano.service.estado;

import com.g14.capitalhumano.entity.Cuestionario;
import com.g14.capitalhumano.service.GestorCuestionario;

/** Ya fue completado: no se puede iniciar de nuevo. */
public class CompletoState implements EstadoCuestionarioState {

    @Override
    public int iniciar(GestorCuestionario gestor, Cuestionario cuestionario) {
        throw new IllegalStateException("El cuestionario ya fue completado");
    }
}
