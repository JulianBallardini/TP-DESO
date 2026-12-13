package com.g14.capitalhumano.service.estado;

import com.g14.capitalhumano.entity.Cuestionario;
import com.g14.capitalhumano.service.GestorCuestionario;

/** Venció el tiempo o los accesos: no se puede continuar. */
public class IncompletoState implements EstadoCuestionarioState {

    @Override
    public int iniciar(GestorCuestionario gestor, Cuestionario cuestionario) {
        throw new IllegalStateException("El cuestionario quedó incompleto y ya no se puede continuar");
    }
}
