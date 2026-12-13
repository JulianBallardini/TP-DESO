package com.g14.capitalhumano.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Estadística que se muestra al consultor al terminar la importación de
 * candidatos (CU006, paso 4): cuántos candidatos se crearon, actualizaron y
 * eliminaron.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ResultadoImportacionDTO {

    private int cantidadCreados;
    private int cantidadActualizados;
    private int cantidadEliminados;
}
