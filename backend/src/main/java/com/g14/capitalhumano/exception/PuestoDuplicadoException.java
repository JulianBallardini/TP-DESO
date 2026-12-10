package com.g14.capitalhumano.exception;

public class PuestoDuplicadoException extends RuntimeException {

    private final String campo;

    public PuestoDuplicadoException(String campo, String mensaje) {
        super(mensaje);
        this.campo = campo;
    }

    public String getCampo() {
        return campo;
    }
}
