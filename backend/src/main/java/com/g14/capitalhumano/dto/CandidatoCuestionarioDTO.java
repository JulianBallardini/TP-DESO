package com.g14.capitalhumano.dto;

import com.g14.capitalhumano.entity.EstadoCuestionario;
import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder

public class CandidatoCuestionarioDTO {
    
    private Integer idCuestionario;
    private Integer nroCandidato;
    private String apellido;
    private String nombre;
    private EstadoCuestionario estado;
}
