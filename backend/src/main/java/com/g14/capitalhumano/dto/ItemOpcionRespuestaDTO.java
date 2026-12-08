package com.g14.capitalhumano.dto;
import lombok.*;

@Getter 
@Setter 
@NoArgsConstructor
@AllArgsConstructor
@Builder 

public class ItemOpcionRespuestaDTO {

	private Integer orden;
	private String descripcion;
	private Integer ordenOriginal;

}
