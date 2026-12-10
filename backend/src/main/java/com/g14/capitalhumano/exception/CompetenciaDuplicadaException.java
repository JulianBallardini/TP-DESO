package com.g14.capitalhumano.exception;

import lombok.Getter;

@Getter
public class CompetenciaDuplicadaException extends RuntimeException {

    private final String campo;

    public CompetenciaDuplicadaException(String nombre) {
        this("nombre", nombre);
    }

    public CompetenciaDuplicadaException(String campo, String valor) {
        super("Ya existe una competencia con el mismo " + campo + " -> " + valor + ".");
        this.campo = campo;
    }
}
