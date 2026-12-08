package com.g14.capitalhumano.dao;

import java.util.List;
import java.util.Optional;

import com.g14.capitalhumano.entity.Evaluacion;

public interface IEvaluacionDAO {

	void guardar(Evaluacion evaluacion);

	Optional<Evaluacion> findById(Integer id);

	List<Evaluacion> listarPorPuesto(Integer idPuesto);
}
