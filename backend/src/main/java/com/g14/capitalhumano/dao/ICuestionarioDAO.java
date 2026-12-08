package com.g14.capitalhumano.dao;

import java.util.List;
import java.util.Optional;

import com.g14.capitalhumano.entity.Cuestionario;
import com.g14.capitalhumano.entity.TipoDocumento;

public interface ICuestionarioDAO {

	void guardar(Cuestionario cuestionario);

	void actualizar(Cuestionario cuestionario);

	Optional<Cuestionario> findById(Integer id);

	Optional<Cuestionario> buscarActivoPorCandidato(Integer idCandidato);

	Optional<Cuestionario> buscarPorClaveYDoc(
		TipoDocumento tipo,
		String nroDocumento,
		String clave);

	List<Cuestionario> listarVencidos();

	List<Cuestionario> listarPorPuestoYEvaluacion(
			Integer idPuesto,
			Integer idEvaluacion);
}
