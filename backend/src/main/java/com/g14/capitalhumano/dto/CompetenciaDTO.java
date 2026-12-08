package com.g14.capitalhumano.dto;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder

public class CompetenciaDTO {
    
    private Integer id;
    private String codigo;
    private String nombre;
    private String descripcion;
    private Boolean activo;
}
