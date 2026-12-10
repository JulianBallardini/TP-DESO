package com.g14.capitalhumano.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class GenerarPreguntaIARequestDTO {

    @NotBlank(message = "Debe seleccionar una competencia.")
    private String codigoCompetencia;

    @NotBlank(message = "Debe seleccionar un factor.")
    private String codigoFactor;

    private String descripcion;

    private Integer idOpcionRespuesta;
}
