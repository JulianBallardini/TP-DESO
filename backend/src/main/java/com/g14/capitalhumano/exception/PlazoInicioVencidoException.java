package com.g14.capitalhumano.exception;

public class PlazoInicioVencidoException extends IllegalStateException {
    public PlazoInicioVencidoException() {
        super("Venció el plazo para iniciar el cuestionario");
    }
}
