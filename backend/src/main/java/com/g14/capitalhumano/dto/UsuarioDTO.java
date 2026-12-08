package com.g14.capitalhumano.dto;

import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder

public class UsuarioDTO {
    
    private Integer idUsuario;
    private String nombre;
    private Boolean activo;
}