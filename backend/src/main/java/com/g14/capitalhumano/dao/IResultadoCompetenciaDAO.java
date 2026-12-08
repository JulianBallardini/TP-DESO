package com.g14.capitalhumano.dao;

import java.util.List;

import com.g14.capitalhumano.entity.ResultadoCompetencia;

public interface IResultadoCompetenciaDAO {

	void guardar(ResultadoCompetencia resultado);

	List<ResultadoCompetencia> listarPorCuestionario(Integer idCuestionario);

	List<ResultadoCompetencia> listarPorCuestionarios(List<Integer> idsCuestionarios);
}
