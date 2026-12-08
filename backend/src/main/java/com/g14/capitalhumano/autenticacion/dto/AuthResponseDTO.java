package com.g14.capitalhumano.autenticacion.dto;

import com.g14.capitalhumano.dto.CandidatoCuestionarioDTO;
import com.g14.capitalhumano.dto.UsuarioDTO;
import lombok.*;

//Respuesta unificada de autenticación con token JWT y datos del actor autenticado.

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder

public class AuthResponseDTO {
    private String token;
    private String tipoToken;
    private String rol;
    private UsuarioDTO consultor;
    private CandidatoCuestionarioDTO candidato;

}
