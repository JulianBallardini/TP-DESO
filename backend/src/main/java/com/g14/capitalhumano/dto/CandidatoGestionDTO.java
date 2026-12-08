package com.g14.capitalhumano.dto;

import com.g14.capitalhumano.entity.TipoDocumento;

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
public class CandidatoGestionDTO {

	    private Integer nroCandidato;
	        private String apellido;
		    private String nombre;
		        private TipoDocumento tipoDocumento;
			    private String nroDocumento;
			        private String email;

}
