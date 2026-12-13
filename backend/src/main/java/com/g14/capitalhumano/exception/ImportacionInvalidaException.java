package com.g14.capitalhumano.exception;

import java.util.List;
import java.util.Objects;

/**
 * Se lanza cuando el archivo CSV de candidatos no se puede importar porque
 * tiene problemas de formato o de contenido (CU006).
 * <p>
 * Lleva la lista completa de problemas encontrados, uno por elemento, para
 * que el consultor pueda corregir el archivo de una sola vez en lugar de ir
 * descubriendo los errores de a uno.
 */
public class ImportacionInvalidaException extends RuntimeException {

    private final List<String> errores;

    public ImportacionInvalidaException(List<String> errores) {
        super("El archivo CSV no es válido. Corrija los errores indicados y vuelva a importar.");
        this.errores = List.copyOf(Objects.requireNonNull(errores, "errores"));
    }

    /** @return los problemas detectados, en el orden en que se encontraron (no modificable) */
    public List<String> getErrores() {
        return errores;
    }
}
