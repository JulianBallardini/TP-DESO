package com.g14.capitalhumano.exception;

import com.g14.capitalhumano.autenticacion.exception.AutenticacionException;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.server.ResponseStatusException;

import java.util.LinkedHashMap;
import java.util.Map;
import lombok.extern.slf4j.Slf4j;

/**
 *  * Manejador global de excepciones REST para traducir errores de negocio y validación
 *   * a respuestas JSON consistentes.
 *    */
@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

	    @ExceptionHandler(AutenticacionException.class)
	        public ResponseEntity<Map<String, Object>> manejarAutenticacionException(
				            AutenticacionException ex) {

			        Map<String, Object> body = new LinkedHashMap<>();

				        body.put("status", HttpStatus.UNAUTHORIZED.value());
					        body.put("error", HttpStatus.UNAUTHORIZED.getReasonPhrase());
						        body.put("mensaje", ex.getMessage());

							        return ResponseEntity
									                .status(HttpStatus.UNAUTHORIZED)
											                .body(body);
								    }

	        @ExceptionHandler(PreguntaDuplicadaException.class)
		    public ResponseEntity<Map<String, Object>> manejarPreguntaDuplicada(
				                PreguntaDuplicadaException ex) {

			            Map<String, Object> body = new LinkedHashMap<>();

				            body.put("status", HttpStatus.CONFLICT.value());
					            body.put("error", HttpStatus.CONFLICT.getReasonPhrase());
						            body.put("mensaje", ex.getMessage());
							            body.put("campo", ex.getCampo());

								            return ResponseEntity
										                    .status(HttpStatus.CONFLICT)
												                    .body(body);
									        }

	    @ExceptionHandler(PuestoDuplicadoException.class)
	    public ResponseEntity<Map<String, Object>> manejarPuestoDuplicado(
			    PuestoDuplicadoException ex) {

		    Map<String, Object> body = new LinkedHashMap<>();

		    body.put("status", HttpStatus.CONFLICT.value());
		    body.put("error", HttpStatus.CONFLICT.getReasonPhrase());
		    body.put("mensaje", ex.getMessage());
		    body.put("campo", ex.getCampo());

		    return ResponseEntity
			    .status(HttpStatus.CONFLICT)
			    .body(body);
	    }
	        @ExceptionHandler(CompetenciaDuplicadaException.class)
		    public ResponseEntity<Map<String, Object>> manejarCompetenciaDuplicada(
				                CompetenciaDuplicadaException ex) {

			            Map<String, Object> body = new LinkedHashMap<>();

				            body.put("status", HttpStatus.CONFLICT.value());
					            body.put("error", HttpStatus.CONFLICT.getReasonPhrase());
						            body.put("mensaje", ex.getMessage());
							            body.put("campo", ex.getCampo());

								            return ResponseEntity
										                    .status(HttpStatus.CONFLICT)
												                    .body(body);
									        }

	        @ExceptionHandler(ServicioIAException.class)
		    public ResponseEntity<Map<String, Object>> manejarServicioIA(ServicioIAException ex) {
			        log.warn("Error al comunicarse con el servicio de IA: {}", ex.getMessage());
			        Map<String, Object> body = new LinkedHashMap<>();
			        body.put("status", HttpStatus.SERVICE_UNAVAILABLE.value());
			        body.put("error", HttpStatus.SERVICE_UNAVAILABLE.getReasonPhrase());
			        body.put("mensaje", ex.getMessage() != null ? ex.getMessage() : ServicioIAException.MENSAJE_DEFECTO);
			        return ResponseEntity
					                .status(HttpStatus.SERVICE_UNAVAILABLE)
					                .body(body);
		    }

		    @ExceptionHandler(MethodArgumentNotValidException.class)
		        public ResponseEntity<Map<String, Object>> manejarValidacion(
					            MethodArgumentNotValidException ex) {

				        Map<String, String> errores = new LinkedHashMap<>();

					        ex.getBindingResult()
							                .getFieldErrors()
									                .forEach(err ->
													                        errores.putIfAbsent(
																	                                err.getField(),
																					                                err.getDefaultMessage()
																									                        )
																                );

						        String mensaje = errores.values()
								                .stream()
										                .findFirst()
												                .orElse("Los datos enviados no son válidos.");

							        Map<String, Object> body = new LinkedHashMap<>();

								        body.put("status", HttpStatus.BAD_REQUEST.value());
									        body.put("error", HttpStatus.BAD_REQUEST.getReasonPhrase());
										        body.put("mensaje", mensaje);
											        body.put("errores", errores);

												        return ResponseEntity
														                .badRequest()
																                .body(body);
													    }

		        @ExceptionHandler(HttpMessageNotReadableException.class)
			    public ResponseEntity<Map<String, Object>> manejarJsonInvalido(
					                HttpMessageNotReadableException ex) {

				            Map<String, Object> body = new LinkedHashMap<>();

					            body.put("status", HttpStatus.BAD_REQUEST.value());
						            body.put("error", HttpStatus.BAD_REQUEST.getReasonPhrase());
							            body.put("mensaje", "El formato de la solicitud no es válido.");

								            return ResponseEntity
										                    .badRequest()
												                    .body(body);
									        }

			    @ExceptionHandler(IllegalArgumentException.class)
			        public ResponseEntity<Map<String, Object>> manejarIllegalArgument(
						            IllegalArgumentException ex) {

					        Map<String, Object> body = new LinkedHashMap<>();

						        body.put("status", HttpStatus.BAD_REQUEST.value());
							        body.put("error", HttpStatus.BAD_REQUEST.getReasonPhrase());
								        body.put("mensaje", ex.getMessage());

									        return ResponseEntity
											                .badRequest()
													                .body(body);
										    }


			    @ExceptionHandler(ResponseStatusException.class)
			    public ResponseEntity<Map<String, Object>> manejarResponseStatus(
					            ResponseStatusException ex) {

				        HttpStatus status = HttpStatus.resolve(ex.getStatusCode().value());
				        Map<String, Object> body = new LinkedHashMap<>();

				        body.put("status", ex.getStatusCode().value());
				        body.put("error", status != null ? status.getReasonPhrase() : ex.getStatusCode().toString());
				        body.put("mensaje", ex.getReason() != null ? ex.getReason() : "Error en la solicitud.");

				        return ResponseEntity
						                .status(ex.getStatusCode())
						                .body(body);
			    }

			    @ExceptionHandler(Exception.class)
			    public ResponseEntity<Map<String, Object>> manejarErrorGeneral(
					            Exception ex) {

				        log.error("Error no controlado", ex);

					    Map<String, Object> body = new LinkedHashMap<>();

					        body.put("status", HttpStatus.INTERNAL_SERVER_ERROR.value());
						    body.put("error", HttpStatus.INTERNAL_SERVER_ERROR.getReasonPhrase());
						        body.put("mensaje",
									            ex.getMessage() != null
										                        ? ex.getMessage()
													                    : ex.getClass().getSimpleName());

							    return ResponseEntity
								                .status(HttpStatus.INTERNAL_SERVER_ERROR)
										            .body(body);
						    }
}
