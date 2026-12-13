package com.g14.capitalhumano.exception;

import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

/**
 * Traduce a JSON los errores propios de la importación de candidatos (CU006),
 * con el mismo formato ({@code status}, {@code error}, {@code mensaje}) que
 * {@link GlobalExceptionHandler}.
 * <p>
 * Está separado a propósito para no editar el manejador global, que tocan
 * varias personas del grupo. Lleva {@code HIGHEST_PRECEDENCE} porque Spring
 * consulta los {@code @RestControllerAdvice} en orden y se queda con el primero
 * que tenga un manejador que aplique: sin esto, el manejador genérico del
 * global podría atender estas excepciones antes que este.
 */
@RestControllerAdvice
@Order(Ordered.HIGHEST_PRECEDENCE)
public class ImportacionExceptionHandler {

    @ExceptionHandler(ImportacionInvalidaException.class)
    public ResponseEntity<Map<String, Object>> manejarImportacionInvalida(ImportacionInvalidaException ex) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("status", HttpStatus.BAD_REQUEST.value());
        body.put("error", HttpStatus.BAD_REQUEST.getReasonPhrase());
        body.put("mensaje", ex.getMessage());
        body.put("errores", ex.getErrores());
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(body);
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<Map<String, Object>> manejarArchivoDemasiadoGrande(MaxUploadSizeExceededException ex) {
        HttpStatus estado = HttpStatus.valueOf(413);
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("status", estado.value());
        body.put("error", estado.getReasonPhrase());
        body.put("mensaje", "El archivo supera el tamaño máximo permitido para importar.");
        return ResponseEntity.status(estado).body(body);
    }
}
