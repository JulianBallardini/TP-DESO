package com.g14.capitalhumano.dao;

import java.util.List;
import java.util.Optional;

import com.g14.capitalhumano.entity.Competencia;

public interface ICompetenciaDAO {

	List<Competencia> buscar(String nombre);

	Optional<Competencia> findByCodigo(String codigo);

	boolean existePorCodigo(String codigo);

	boolean existePorNombre(String nombre);

	boolean existePorNombreExcluyendoCodigo(String nombre, String codigo);

	void guardar(Competencia competencia);

	void actualizar(Competencia competencia);

	void eliminarLogico(String codigo);

	boolean validarEnUso(String codigo);
}
