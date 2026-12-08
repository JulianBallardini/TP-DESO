package com.g14.capitalhumano.dao;

import java.util.List;
import java.util.Optional;
import com.g14.capitalhumano.entity.OpcionRespuesta;


public interface IOpcionRespuestaDAO{
	
	List<OpcionRespuesta> buscarOpciones(String nombre);

    boolean existePorNombre(String nombre);

    Optional<OpcionRespuesta> findById(Integer id);

    void guardar(OpcionRespuesta opcion);

    void actualizar(OpcionRespuesta opcion);

    void eliminarLogico(Integer id);

    boolean validarEnUso(Integer id);
	
}
