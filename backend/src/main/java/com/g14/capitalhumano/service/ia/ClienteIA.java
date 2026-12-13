package com.g14.capitalhumano.service.ia;

import com.g14.capitalhumano.dto.PreguntaDTO;

/**
 * Puerto de integración con el proveedor de IA para generar preguntas (CU 33).
 */
public interface ClienteIA {

    PreguntaDTO generarPregunta(ContextoGeneracionIA contexto);
}
