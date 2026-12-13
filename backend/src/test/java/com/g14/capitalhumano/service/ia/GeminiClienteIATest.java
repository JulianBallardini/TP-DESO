package com.g14.capitalhumano.service.ia;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withServerError;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import java.util.ArrayList;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import com.g14.capitalhumano.dto.OpcionPreguntaDTO;
import com.g14.capitalhumano.dto.PreguntaDTO;
import com.g14.capitalhumano.entity.Competencia;
import com.g14.capitalhumano.entity.Factor;
import com.g14.capitalhumano.entity.ItemOpcionRespuesta;
import com.g14.capitalhumano.entity.OpcionRespuesta;
import com.g14.capitalhumano.exception.ServicioIAException;

import tools.jackson.databind.ObjectMapper;

class GeminiClienteIATest {

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Test
    void siFaltaApiKeyLanzaServicioIAExceptionSinLlamarAlServicio() {
        GeminiClienteIA cliente = new GeminiClienteIA(
                RestClient.builder().baseUrl("https://generativelanguage.googleapis.com").build(),
                objectMapper,
                "",
                "gemini-3.5-flash-lite"
        );

        assertThatThrownBy(() -> cliente.generarPregunta(contextoEjemplo()))
                .isInstanceOf(ServicioIAException.class)
                .hasMessage(ServicioIAException.MENSAJE_DEFECTO);
    }

    @Test
    void parseaRespuestaValidaDeGeminiEnPreguntaDTO() {
        RestClient.Builder builder = RestClient.builder()
                .baseUrl("https://generativelanguage.googleapis.com");
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();

        String geminiJson = """
                {
                  "candidates": [
                    {
                      "content": {
                        "parts": [
                          {
                            "text": "{\\"nombre\\":\\"ESCUCHA EN REUNIONES\\",\\"textoPregunta\\":\\"¿CÓMO ACTÚA ANTE DISCREPANCIAS EN UNA REUNIÓN?\\",\\"descripcion\\":\\"EVALÚA ESCUCHA ACTIVA\\",\\"idOpcionRespuesta\\":7,\\"ponderaciones\\":[{\\"orden\\":1,\\"ponderacion\\":2.0},{\\"orden\\":2,\\"ponderacion\\":8.0}]}"
                          }
                        ]
                      }
                    }
                  ]
                }
                """;

        server.expect(requestTo("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header("x-goog-api-key", "test-key"))
                .andRespond(withSuccess(geminiJson, MediaType.APPLICATION_JSON));

        GeminiClienteIA cliente = new GeminiClienteIA(
                builder.build(),
                objectMapper,
                "test-key",
                "gemini-3.5-flash-lite"
        );

        PreguntaDTO dto = cliente.generarPregunta(contextoEjemplo());

        server.verify();
        assertThat(dto.getNombre()).isEqualTo("ESCUCHA EN REUNIONES");
        assertThat(dto.getTextoPregunta()).isEqualTo("¿CÓMO ACTÚA ANTE DISCREPANCIAS EN UNA REUNIÓN?");
        assertThat(dto.getDescripcion()).isEqualTo("EVALÚA ESCUCHA ACTIVA");
        assertThat(dto.getIdOpcionRespuesta()).isEqualTo(7);
        assertThat(dto.getOpcionesPregunta())
                .extracting(OpcionPreguntaDTO::getPonderacion)
                .containsExactly(2.0, 8.0);
    }

    @Test
    void siGeminiRespondeErrorHttpLanzaServicioIAException() {
        RestClient.Builder builder = RestClient.builder()
                .baseUrl("https://generativelanguage.googleapis.com");
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();

        server.expect(requestTo("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent"))
                .andExpect(method(HttpMethod.POST))
                .andRespond(withServerError());

        GeminiClienteIA cliente = new GeminiClienteIA(
                builder.build(),
                objectMapper,
                "test-key",
                "gemini-3.5-flash-lite"
        );

        assertThatThrownBy(() -> cliente.generarPregunta(contextoEjemplo()))
                .isInstanceOf(ServicioIAException.class)
                .hasMessage(ServicioIAException.MENSAJE_DEFECTO);
        server.verify();
    }

    private ContextoGeneracionIA contextoEjemplo() {
        Competencia comp = new Competencia("C1", "COMUNICACION", "HABILIDAD COMUNICATIVA", true, new ArrayList<>());
        Factor factor = new Factor("F1", "ESCUCHA", "ESCUCHA ACTIVA", 1, true, comp, new ArrayList<>());
        OpcionRespuesta escala = new OpcionRespuesta(7, "FRECUENCIA", "ESCALA", true, new ArrayList<>());
        escala.getItems().add(new ItemOpcionRespuesta(1, 1, "NUNCA", escala));
        escala.getItems().add(new ItemOpcionRespuesta(2, 2, "SIEMPRE", escala));
        return new ContextoGeneracionIA(comp, factor, null, null, List.of(escala), List.of());
    }
}
