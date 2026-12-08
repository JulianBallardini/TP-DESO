package com.g14.capitalhumano.dao;

import java.util.List;
import java.util.Optional;
import com.g14.capitalhumano.entity.Pregunta;

public interface IPreguntaDAO {

    List<Pregunta> buscarPreguntas(String comp, String factor, String nombre);

    Optional<Pregunta> findById(int id);

    void guardar(Pregunta preg);

    void actualizar(Pregunta preg);

    void eliminarLogico(int id);

    List<Pregunta> eliminarPorFactor(String codigoFactor);

    List<Pregunta> buscarActivasPorFactor(String codigoFactor);
}
