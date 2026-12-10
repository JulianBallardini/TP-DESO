package com.g14.capitalhumano.service.ia;

import java.util.List;

import com.g14.capitalhumano.entity.Competencia;
import com.g14.capitalhumano.entity.Factor;
import com.g14.capitalhumano.entity.OpcionRespuesta;
import com.g14.capitalhumano.entity.Pregunta;

/**
 * Contexto con los datos de dominio necesarios para solicitar a la IA
 * la generación de una nueva pregunta (CU 33).
 */
public record ContextoGeneracionIA(
        Competencia competencia,
        Factor factor,
        String descripcionContexto,
        Integer idOpcionRespuestaPreferida,
        List<OpcionRespuesta> escalasDisponibles,
        List<Pregunta> preguntasExistentes
) {
}
