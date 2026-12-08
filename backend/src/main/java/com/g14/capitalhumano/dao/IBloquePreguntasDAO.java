package com.g14.capitalhumano.dao;

import java.util.List;
import java.util.Optional;

import com.g14.capitalhumano.entity.BloquePreguntas;

public interface IBloquePreguntasDAO {

	void guardar(BloquePreguntas bloque);

	void actualizar(BloquePreguntas bloque);

	Optional<BloquePreguntas> findById(Integer id);

	List<BloquePreguntas> recuperarBloquesPorCuestionario(Integer cuestionarioId);
}
