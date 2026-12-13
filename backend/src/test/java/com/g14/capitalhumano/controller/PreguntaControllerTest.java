package com.g14.capitalhumano.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import com.g14.capitalhumano.dto.GenerarPreguntaIARequestDTO;
import com.g14.capitalhumano.dto.OpcionPreguntaDTO;
import com.g14.capitalhumano.dto.PreguntaDTO;
import com.g14.capitalhumano.exception.GlobalExceptionHandler;
import com.g14.capitalhumano.exception.ServicioIAException;
import com.g14.capitalhumano.service.GestorPreguntas;

@ExtendWith(MockitoExtension.class)
class PreguntaControllerTest {

    @Mock
    private GestorPreguntas gestorPreguntas;

    @InjectMocks
    private PreguntaController controller;

    private MockMvc mvc;

    @BeforeEach
    void prepararMvc() {
        mvc = MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    @Test
    void cu033_generarPreguntaConIAValida_retorna200YPreguntaSugerida() throws Exception {
        PreguntaDTO sugerida = PreguntaDTO.builder()
                .codigoCompetencia("COMP001")
                .nombreCompetencia("GESTION DE PROYECTOS")
                .codigoFactor("FAC001")
                .nombreFactor("ALCANCE")
                .nombre("GESTION DE CAMBIOS")
                .textoPregunta("¿CON QUÉ FRECUENCIA DOCUMENTA LOS CAMBIOS DE ALCANCE?")
                .descripcion("MIDE CONTROL DE CAMBIOS")
                .idOpcionRespuesta(1)
                .nombreOpcionRespuesta("FRECUENCIA")
                .opcionesPregunta(List.of(
                        OpcionPreguntaDTO.builder().orden(1).descripcion("NUNCA").ponderacion(2.0).build(),
                        OpcionPreguntaDTO.builder().orden(2).descripcion("SIEMPRE").ponderacion(8.0).build()
                ))
                .build();

        when(gestorPreguntas.generarPreguntaConIA(any(GenerarPreguntaIARequestDTO.class))).thenReturn(sugerida);

        mvc.perform(post("/api/preguntas/generar-ia")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"codigoCompetencia\":\"COMP001\",\"codigoFactor\":\"FAC001\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.codigoCompetencia").value("COMP001"))
                .andExpect(jsonPath("$.codigoFactor").value("FAC001"))
                .andExpect(jsonPath("$.nombre").value("GESTION DE CAMBIOS"))
                .andExpect(jsonPath("$.idOpcionRespuesta").value(1))
                .andExpect(jsonPath("$.opcionesPregunta[1].ponderacion").value(8.0));
    }

    @Test
    void cu033_generarPreguntaSinCompetenciaOFactor_retorna400() throws Exception {
        mvc.perform(post("/api/preguntas/generar-ia")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"codigoCompetencia\":\"\",\"codigoFactor\":\"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.errores.codigoCompetencia").exists())
                .andExpect(jsonPath("$.errores.codigoFactor").exists());

        verifyNoInteractions(gestorPreguntas);
    }

    @Test
    void cu033_cuandoServicioIAFalla_retorna503ConMensajeEsperado() throws Exception {
        when(gestorPreguntas.generarPreguntaConIA(any(GenerarPreguntaIARequestDTO.class)))
                .thenThrow(new ServicioIAException());

        mvc.perform(post("/api/preguntas/generar-ia")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"codigoCompetencia\":\"COMP001\",\"codigoFactor\":\"FAC001\"}"))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.status").value(503))
                .andExpect(jsonPath("$.mensaje").value(ServicioIAException.MENSAJE_DEFECTO));
    }
}
