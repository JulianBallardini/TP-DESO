package com.g14.capitalhumano.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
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

import com.g14.capitalhumano.dao.IFactorDAO;
import com.g14.capitalhumano.dto.CompetenciaDTO;
import com.g14.capitalhumano.exception.CompetenciaDuplicadaException;
import com.g14.capitalhumano.exception.GlobalExceptionHandler;
import com.g14.capitalhumano.service.GestorCompetencias;

@ExtendWith(MockitoExtension.class)
class CompetenciaControllerTest {

    @Mock
    private IFactorDAO factorDAO;

    @Mock
    private GestorCompetencias gestorCompetencias;

    @InjectMocks
    private CompetenciaController controller;

    private MockMvc mvc;

    @BeforeEach
    void prepararMvc() {
        mvc = MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    @Test
    void cu013_altaCompetenciaValida_retorna201YCompetenciaCreada() throws Exception {
        CompetenciaDTO creada = CompetenciaDTO.builder()
                .codigo("COMP_01")
                .nombre("TRABAJO EN EQUIPO")
                .descripcion("COLABORACIÓN EFECTIVA")
                .activo(true)
                .build();
        when(gestorCompetencias.altaCompetencia(any(CompetenciaDTO.class))).thenReturn(creada);

        mvc.perform(post("/api/competencias")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"codigo\":\"comp_01\",\"nombre\":\"trabajo en equipo\",\"descripcion\":\"Colaboración efectiva\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.codigo").value("COMP_01"))
                .andExpect(jsonPath("$.nombre").value("TRABAJO EN EQUIPO"))
                .andExpect(jsonPath("$.descripcion").value("COLABORACIÓN EFECTIVA"))
                .andExpect(jsonPath("$.activo").value(true));
    }

    @Test
    void cu013_altaConOmisionesOLongitudInvalida_retorna400() throws Exception {
        when(gestorCompetencias.altaCompetencia(any(CompetenciaDTO.class)))
                .thenThrow(new IllegalArgumentException("La competencia debe tener un código.\nLa competencia debe tener un nombre."));

        mvc.perform(post("/api/competencias")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"codigo\":\"\",\"nombre\":\"\",\"descripcion\":\"Desc\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.mensaje").value("La competencia debe tener un código.\nLa competencia debe tener un nombre."));
    }

    @Test
    void cu013_altaConCodigoONombreDuplicado_retorna409ConCampo() throws Exception {
        when(gestorCompetencias.altaCompetencia(any(CompetenciaDTO.class)))
                .thenThrow(new CompetenciaDuplicadaException("codigo", "COMP_01"));

        mvc.perform(post("/api/competencias")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"codigo\":\"COMP_01\",\"nombre\":\"OTRA\",\"descripcion\":\"DESC\"}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.campo").value("codigo"))
                .andExpect(jsonPath("$.mensaje").value("Ya existe una competencia con el mismo codigo -> COMP_01."));
    }

    @Test
    void cu013_altaConJsonMalformado_retorna400() throws Exception {
        mvc.perform(post("/api/competencias")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{json-invalido"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));
    }

    @Test
    void listarCompetencias_sinFiltro_delegaConNullYRetorna200() throws Exception {
        CompetenciaDTO comp = CompetenciaDTO.builder()
                .codigo("LIDER")
                .nombre("LIDERAZGO")
                .descripcion("DESC")
                .activo(true)
                .build();
        when(gestorCompetencias.buscarCompetencias(null)).thenReturn(List.of(comp));

        mvc.perform(get("/api/competencias"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].codigo").value("LIDER"))
                .andExpect(jsonPath("$[0].nombre").value("LIDERAZGO"));

        verify(gestorCompetencias).buscarCompetencias(null);
    }
}
