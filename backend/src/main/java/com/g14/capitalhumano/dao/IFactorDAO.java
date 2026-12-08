package com.g14.capitalhumano.dao;

import java.util.List;
import java.util.Optional;

import com.g14.capitalhumano.entity.Factor;

public interface IFactorDAO {

    List<Factor> buscar(String comp, String nombre);

    Optional<Factor> findByCodigo(String codigo);
    
    void guardar(Factor factor);

    void actualizar(Factor factor);

    void eliminarLogico(String codigo);

    List<Factor> buscarPorCompetencia(String codigoCompetencia);
}
