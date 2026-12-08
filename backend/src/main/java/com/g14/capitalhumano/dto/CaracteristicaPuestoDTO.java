package com.g14.capitalhumano.dto;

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
public class CaracteristicaPuestoDTO {

	private String codigoCompetencia;
	private String nombreCompetencia;
	private Double ponderacionMinima;
}
