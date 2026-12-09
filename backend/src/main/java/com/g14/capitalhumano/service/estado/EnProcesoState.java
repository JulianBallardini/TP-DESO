package com.g14.capitalhumano.service.estado;

import com.g14.capitalhumano.entity.Cuestionario;
import com.g14.capitalhumano.service.GestorCuestionario;

/** Ya se inició: retoma por el primer bloque pendiente. */
public class EnProcesoState implements EstadoCuestionarioState {

    @Override
    public int iniciar(GestorCuestionario gestor, Cuestionario cuestionario) {
        return gestor.retomar(cuestionario);
    }
}
