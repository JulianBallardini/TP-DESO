package com.g14.capitalhumano.dao;

import java.util.Optional;

import com.g14.capitalhumano.entity.OpcionPregunta;

public interface IOpcionPreguntaDAO {

	Optional<OpcionPregunta> findById(Integer id);

}
