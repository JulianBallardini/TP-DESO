package com.g14.capitalhumano.exception;

/**
 * Excepción lanzada cuando el servicio externo de IA (CU 33) no está configurado,
 * no responde o devuelve una respuesta inválida.
 */
public class ServicioIAException extends RuntimeException {

    public static final String MENSAJE_DEFECTO =
            "Ocurrió un error al comunicarse con el servicio de IA. Intente nuevamente más tarde";

    public ServicioIAException() {
        super(MENSAJE_DEFECTO);
    }

    public ServicioIAException(String message) {
        super(message);
    }

    public ServicioIAException(String message, Throwable cause) {
        super(message, cause);
    }
}
