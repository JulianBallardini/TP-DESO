package com.g14.capitalhumano.service.ia;

import java.time.Duration;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.client.RestClient;

import com.g14.capitalhumano.dto.OpcionPreguntaDTO;
import com.g14.capitalhumano.dto.PreguntaDTO;
import com.g14.capitalhumano.entity.ItemOpcionRespuesta;
import com.g14.capitalhumano.entity.OpcionRespuesta;
import com.g14.capitalhumano.entity.Pregunta;
import com.g14.capitalhumano.exception.ServicioIAException;

import lombok.extern.slf4j.Slf4j;
import tools.jackson.databind.ObjectMapper;

/**
 * Implementación de {@link ClienteIA} que consume la API gratuita de Google Gemini
 * mediante {@link RestClient} con salida JSON estructurada.
 */
@Slf4j
@Service
@ConditionalOnProperty(name = "app.ia.mock", havingValue = "false", matchIfMissing = true)
public class GeminiClienteIA implements ClienteIA {

    private final RestClient restClient;
    private final ObjectMapper objectMapper;
    private final String apiKey;
    private final String model;

    @Autowired
    public GeminiClienteIA(
            ObjectProvider<RestClient.Builder> restClientBuilderProvider,
            ObjectMapper objectMapper,
            @Value("${app.ia.gemini.api-key:}") String apiKey,
            @Value("${app.ia.gemini.model:gemini-3.5-flash-lite}") String model,
            @Value("${app.ia.gemini.base-url:https://generativelanguage.googleapis.com}") String baseUrl,
            @Value("${app.ia.gemini.timeout-ms:15000}") long timeoutMs) {
        this(
                construirRestClient(
                        restClientBuilderProvider.getIfAvailable(RestClient::builder),
                        baseUrl,
                        timeoutMs
                ),
                objectMapper,
                apiKey,
                model
        );
    }

    GeminiClienteIA(
            RestClient restClient,
            ObjectMapper objectMapper,
            String apiKey,
            String model) {
        this.restClient = restClient;
        this.objectMapper = objectMapper;
        this.apiKey = apiKey != null ? apiKey.trim() : "";
        this.model = StringUtils.hasText(model) ? model.trim() : "gemini-3.5-flash-lite";
    }

    private static RestClient construirRestClient(
            RestClient.Builder restClientBuilder, String baseUrl, long timeoutMs) {
        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        Duration timeout = Duration.ofMillis(Math.max(1000L, timeoutMs));
        requestFactory.setConnectTimeout(timeout);
        requestFactory.setReadTimeout(timeout);
        return restClientBuilder
                .baseUrl(baseUrl)
                .requestFactory(requestFactory)
                .build();
    }

    @Override
    public PreguntaDTO generarPregunta(ContextoGeneracionIA contexto) {
        if (!StringUtils.hasText(apiKey)) {
            throw new ServicioIAException();
        }

        Map<String, Object> body = construirPayloadGemini(construirPrompt(contexto));

        try {
            GeminiResponse respuesta = restClient.post()
                    .uri("/v1beta/models/{model}:generateContent", model)
                    .header("x-goog-api-key", apiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .accept(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .body(GeminiResponse.class);

            String textoJson = extraerTexto(respuesta);
            GeminiPreguntaPayload payload = objectMapper.readValue(
                    limpiarJson(textoJson),
                    GeminiPreguntaPayload.class
            );
            return mapearAPreguntaDTO(payload, contexto);
        } catch (ServicioIAException ex) {
            throw ex;
        } catch (Exception ex) {
            log.warn("Fallo al generar pregunta con Gemini ({}): {}", model, ex.getMessage());
            throw new ServicioIAException(ServicioIAException.MENSAJE_DEFECTO, ex);
        }
    }

    private String construirPrompt(ContextoGeneracionIA contexto) {
        String escalasTexto = contexto.escalasDisponibles().stream()
                .map(this::formatearEscala)
                .collect(Collectors.joining("\n"));

        String existentesTexto = contexto.preguntasExistentes().isEmpty()
                ? "Ninguna."
                : contexto.preguntasExistentes().stream()
                        .map(p -> "- " + p.getNombre() + ": " + p.getTextoPregunta())
                        .collect(Collectors.joining("\n"));

        StringBuilder sb = new StringBuilder();
        sb.append("Eres un especialista en evaluación de competencias para selección de personal en el rubro TIC.\n")
          .append("Genera UNA pregunta de evaluación de opción múltiple en ESPAÑOL y en MAYÚSCULAS.\n\n")
          .append("Competencia: ").append(contexto.competencia().getNombre())
          .append(" (").append(contexto.competencia().getDescripcion()).append(")\n")
          .append("Factor: ").append(contexto.factor().getNombre())
          .append(" (").append(contexto.factor().getDescripcion()).append(")\n");

        if (StringUtils.hasText(contexto.descripcionContexto())) {
            sb.append("Contexto adicional del consultor: ")
              .append(contexto.descripcionContexto().trim())
              .append("\n");
        }
        if (contexto.idOpcionRespuestaPreferida() != null) {
            sb.append("ID de escala preferida por el consultor (úsala si resulta adecuada): ")
              .append(contexto.idOpcionRespuestaPreferida())
              .append("\n");
        }

        sb.append("\nEscalas de respuesta disponibles (elige exactamente un idOpcionRespuesta de esta lista):\n")
          .append(escalasTexto)
          .append("\n\nPreguntas ya existentes en este factor (NO repetir nombre ni enunciado):\n")
          .append(existentesTexto)
          .append("\n\nReglas estrictas para la respuesta JSON:\n")
          .append("- nombre: título corto y representativo en MAYÚSCULAS (máximo 150 caracteres).\n")
          .append("- textoPregunta: enunciado claro de la pregunta acorde al factor y a la escala elegida, en MAYÚSCULAS (máximo 500 caracteres).\n")
          .append("- descripcion: breve aclaración para el consultor en MAYÚSCULAS (máximo 225 caracteres).\n")
          .append("- idOpcionRespuesta: entero exacto de una de las escalas listadas.\n")
          .append("- ponderaciones: un elemento por cada ítem de la escala elegida con su mismo 'orden' y 'ponderacion' >= 0, cuya suma total sea EXACTAMENTE 10.");

        return sb.toString();
    }

    private String formatearEscala(OpcionRespuesta escala) {
        String items = escala.getItems().stream()
                .sorted(Comparator.comparing(ItemOpcionRespuesta::getOrden))
                .map(i -> i.getOrden() + ": " + i.getDescripcion())
                .collect(Collectors.joining(", "));
        return "- ID " + escala.getId() + " (" + escala.getNombre() + "): [" + items + "]";
    }

    private Map<String, Object> construirPayloadGemini(String prompt) {
        Map<String, Object> ponderacionItemProps = new LinkedHashMap<>();
        ponderacionItemProps.put("orden", Map.of("type", "INTEGER"));
        ponderacionItemProps.put("ponderacion", Map.of("type", "NUMBER"));

        Map<String, Object> ponderacionItemSchema = new LinkedHashMap<>();
        ponderacionItemSchema.put("type", "OBJECT");
        ponderacionItemSchema.put("properties", ponderacionItemProps);
        ponderacionItemSchema.put("required", List.of("orden", "ponderacion"));

        Map<String, Object> ponderacionesSchema = new LinkedHashMap<>();
        ponderacionesSchema.put("type", "ARRAY");
        ponderacionesSchema.put("items", ponderacionItemSchema);

        Map<String, Object> properties = new LinkedHashMap<>();
        properties.put("nombre", Map.of("type", "STRING"));
        properties.put("textoPregunta", Map.of("type", "STRING"));
        properties.put("descripcion", Map.of("type", "STRING"));
        properties.put("idOpcionRespuesta", Map.of("type", "INTEGER"));
        properties.put("ponderaciones", ponderacionesSchema);

        Map<String, Object> responseSchema = new LinkedHashMap<>();
        responseSchema.put("type", "OBJECT");
        responseSchema.put("properties", properties);
        responseSchema.put("required", List.of(
                "nombre", "textoPregunta", "descripcion", "idOpcionRespuesta", "ponderaciones"));

        Map<String, Object> generationConfig = new LinkedHashMap<>();
        generationConfig.put("temperature", 0.7);
        generationConfig.put("responseMimeType", "application/json");
        generationConfig.put("responseSchema", responseSchema);

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("contents", List.of(Map.of("parts", List.of(Map.of("text", prompt)))));
        payload.put("generationConfig", generationConfig);
        return payload;
    }

    private String extraerTexto(GeminiResponse respuesta) {
        if (respuesta == null || respuesta.candidates() == null || respuesta.candidates().isEmpty()) {
            throw new ServicioIAException();
        }
        GeminiCandidate primero = respuesta.candidates().getFirst();
        if (primero == null || primero.content() == null
                || primero.content().parts() == null || primero.content().parts().isEmpty()) {
            throw new ServicioIAException();
        }
        String texto = primero.content().parts().getFirst().text();
        if (!StringUtils.hasText(texto)) {
            throw new ServicioIAException();
        }
        return texto;
    }

    private String limpiarJson(String raw) {
        String trimmed = raw.trim();
        if (trimmed.startsWith("```")) {
            int firstNewline = trimmed.indexOf('\n');
            int lastFence = trimmed.lastIndexOf("```");
            if (firstNewline > 0 && lastFence > firstNewline) {
                return trimmed.substring(firstNewline + 1, lastFence).trim();
            }
        }
        return trimmed;
    }

    private PreguntaDTO mapearAPreguntaDTO(GeminiPreguntaPayload payload, ContextoGeneracionIA contexto) {
        if (payload == null || !StringUtils.hasText(payload.nombre()) || !StringUtils.hasText(payload.textoPregunta())) {
            throw new ServicioIAException();
        }

        List<OpcionPreguntaDTO> opciones = payload.ponderaciones() == null
                ? List.of()
                : payload.ponderaciones().stream()
                        .filter(p -> p != null && p.orden() != null && p.ponderacion() != null)
                        .map(p -> OpcionPreguntaDTO.builder()
                                .orden(p.orden())
                                .ponderacion(p.ponderacion())
                                .build())
                        .toList();

        return PreguntaDTO.builder()
                .codigoCompetencia(contexto.competencia().getCodigo())
                .nombreCompetencia(contexto.competencia().getNombre())
                .codigoFactor(contexto.factor().getCodigo())
                .nombreFactor(contexto.factor().getNombre())
                .nombre(payload.nombre())
                .textoPregunta(payload.textoPregunta())
                .descripcion(payload.descripcion())
                .idOpcionRespuesta(payload.idOpcionRespuesta())
                .opcionesPregunta(opciones)
                .build();
    }

    private record GeminiResponse(List<GeminiCandidate> candidates) {}

    private record GeminiCandidate(GeminiContent content) {}

    private record GeminiContent(List<GeminiPart> parts) {}

    private record GeminiPart(String text) {}

    private record GeminiPreguntaPayload(
            String nombre,
            String textoPregunta,
            String descripcion,
            Integer idOpcionRespuesta,
            List<GeminiPonderacion> ponderaciones) {}

    private record GeminiPonderacion(Integer orden, Double ponderacion) {}
}
