package com.g14.capitalhumano.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import com.g14.capitalhumano.dto.PuestoDTO;
import com.g14.capitalhumano.exception.GlobalExceptionHandler;
import com.g14.capitalhumano.exception.PuestoDuplicadoException;
import com.g14.capitalhumano.service.GestorPuestos;

@ExtendWith(MockitoExtension.class)
class PuestoControllerTest {

	@Mock
	private GestorPuestos gestorPuestos;

	@InjectMocks
	private PuestoController controller;

	private MockMvc mvc;

	@BeforeEach
	void prepararMvc() {
		mvc = MockMvcBuilders.standaloneSetup(controller)
			.setControllerAdvice(new GlobalExceptionHandler())
			.build();
	}

	@Test
	void cu009_altaPuestoValidoDevuelveCreatedYMensajeDeConfirmacion() throws Exception {
		mvc.perform(post("/api/puestos")
				.contentType(MediaType.APPLICATION_JSON)
				.content("""
					{
					  "codigo": "p002",
					  "nombre": " analista funcional ",
					  "descripcion": "relevamiento de requerimientos",
					  "empresa": "acme",
					  "caracteristicas": [
					    {"codigoCompetencia": "COMP001", "ponderacionMinima": 7.0}
					  ]
					}
					"""))
			.andExpect(status().isCreated())
			.andExpect(jsonPath("$.mensaje")
				.value("El puesto ANALISTA FUNCIONAL se ha creado correctamente ¿Desea cargar otro?"));

		verify(gestorPuestos).altaPuesto(any(PuestoDTO.class));
	}

	@Test
	void cu009_altaConDatosFaltantesDevuelveBadRequest() throws Exception {
		doThrow(new IllegalArgumentException("Falta completar Código. Falta completar Nombre del puesto"))
			.when(gestorPuestos).altaPuesto(any(PuestoDTO.class));

		mvc.perform(post("/api/puestos")
				.contentType(MediaType.APPLICATION_JSON)
				.content("{}"))
			.andExpect(status().isBadRequest())
			.andExpect(jsonPath("$.mensaje")
				.value("Falta completar Código. Falta completar Nombre del puesto"));
	}

	@Test
	void cu009_altaConCodigoONombreDuplicadoDevuelveConflict() throws Exception {
		doThrow(new PuestoDuplicadoException("codigo", "Ya existe un puesto con el código P001"))
			.when(gestorPuestos).altaPuesto(any(PuestoDTO.class));

		mvc.perform(post("/api/puestos")
				.contentType(MediaType.APPLICATION_JSON)
				.content("""
					{
					  "codigo": "P001",
					  "nombre": "OTRO PUESTO",
					  "descripcion": "DESC",
					  "empresa": "ACME",
					  "caracteristicas": [
					    {"codigoCompetencia": "COMP001", "ponderacionMinima": 7.0}
					  ]
					}
					"""))
			.andExpect(status().isConflict())
			.andExpect(jsonPath("$.campo").value("codigo"))
			.andExpect(jsonPath("$.mensaje").value("Ya existe un puesto con el código P001"));
	}

	@Test
	void cu009_jsonMalFormadoDevuelveBadRequestAntesDeInvocarAlGestor() throws Exception {
		mvc.perform(post("/api/puestos")
				.contentType(MediaType.APPLICATION_JSON)
				.content("{"))
			.andExpect(status().isBadRequest())
			.andExpect(jsonPath("$.mensaje").value("El formato de la solicitud no es válido."));

		verifyNoInteractions(gestorPuestos);
	}

	@Test
	void cu008_buscarPuestosDevuelveResultados() throws Exception {
		when(gestorPuestos.buscarPuestos("P001", null, null))
			.thenReturn(List.of(PuestoDTO.builder().puestoId(1).codigo("P001").nombre("ANALISTA").build()));

		mvc.perform(get("/api/puestos").param("codigo", "P001"))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$[0].codigo").value("P001"))
			.andExpect(jsonPath("$[0].nombre").value("ANALISTA"));
	}
}
