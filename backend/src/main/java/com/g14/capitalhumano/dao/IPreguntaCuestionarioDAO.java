package com.g14.capitalhumano.dao;

import java.util.List;

import com.g14.capitalhumano.entity.PreguntaCuestionario;

public interface IPreguntaCuestionarioDAO {

	void guardar(PreguntaCuestionario pregunta);

	void actualizar(PreguntaCuestionario pregunta);

	List<PreguntaCuestionario> recuperarPorBloque(Integer bloqueId);
}
