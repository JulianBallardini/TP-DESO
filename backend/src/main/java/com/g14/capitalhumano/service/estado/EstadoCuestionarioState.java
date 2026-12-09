package com.g14.capitalhumano.service.estado;

import com.g14.capitalhumano.entity.Cuestionario;
import com.g14.capitalhumano.entity.EstadoCuestionario;
import com.g14.capitalhumano.service.GestorCuestionario;

/**
 * Patrón State: cada estado del cuestionario decide qué pasa al iniciarlo.
 */
public interface EstadoCuestionarioState {

    /** Devuelve el número de bloque por el que se sigue, o falla si el estado no lo permite. */
    int iniciar(GestorCuestionario gestor, Cuestionario cuestionario);

    /** Devuelve el State que corresponde al estado guardado en el cuestionario. */
    static EstadoCuestionarioState de(EstadoCuestionario estado) {
        return switch (estado) {
            case ACTIVO -> new ActivoState();
            case EN_PROCESO -> new EnProcesoState();
            case COMPLETO -> new CompletoState();
            case INCOMPLETO -> new IncompletoState();
            case SIN_CONTESTAR -> new SinContestarState();
        };
    }
}
