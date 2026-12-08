package com.g14.capitalhumano.dao;

import java.util.List;
import java.util.Optional;

import com.g14.capitalhumano.entity.Candidato;
import com.g14.capitalhumano.entity.TipoDocumento;

public interface ICandidatoDAO {

	List<Candidato> buscar(String apellido, String nombre, Integer nroCandidato);

	Optional<Candidato> buscarPorDocumento(TipoDocumento tipo,String nroDocumento);

	Optional<Candidato> findById(Integer nroCandidato);

	void guardar(Candidato candidato);

	void actualizar(Candidato candidato);

	void eliminarLogico(Integer nroCandidato);
}
