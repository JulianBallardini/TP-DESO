package com.g14.capitalhumano.dao;

import java.util.List;

import com.g14.capitalhumano.entity.ResultadoFactor;

public interface IResultadoFactorDAO {

	void guardar(ResultadoFactor resultado);

	List<ResultadoFactor> listarPorCuestionario(
		Integer idCuestionario);
}
