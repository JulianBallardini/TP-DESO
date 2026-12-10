package com.g14.capitalhumano.dao;

import com.g14.capitalhumano.entity.Puesto;

import java.util.List;
import java.util.Optional;

public interface IPuestoDAO {

	List<Puesto> buscar(
		String codigo,
		String nombre,
		String empresa
	);

	Puesto findById(int puestoId);

	boolean existePorCodigo(String codigo);

	boolean existePorNombre(String nombre);

	void guardar(Puesto puesto);

	void actualizar(Puesto puesto);

	void eliminarLogico(int puestoId);

	boolean validarEnUso(int puestoId);
}
