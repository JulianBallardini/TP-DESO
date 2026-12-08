package com.grupo30.capitalhumano.evaluaciones.service;

import com.grupo30.capitalhumano.evaluaciones.dao.*;
import com.grupo30.capitalhumano.evaluaciones.dto.*;
import com.grupo30.capitalhumano.evaluaciones.entity.*;

import java.util.Locale;
import java.util.List;
import java.util.ArrayList;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import lombok.RequiredArgsConstructor;

@Service 
@RequiredArgsConstructor 

public class GestorFactores {
    private final IFactorDAO factorDAO;
    private final ICompetenciaDAO competenciaDAO;

    @Transactional
    public void altaFactor(FactorDTO factorDTO) {

        if(factorDTO == null) {
            throw new IllegalArgumentException("El factor no puede ser nulo.");
        }

        String codigo = normalizar(factorDTO.getCodigo());
        String nombre = normalizar(factorDTO.getNombre());
        String descripcion = normalizar(factorDTO.getDescripcion());
        String codigoCompetencia = normalizar(factorDTO.getCodigoCompetencia());
        Integer nroOrden = factorDTO.getNroOrden();

        //agregar buscarPorCompetencia(codigo), buscar(competencia, nombre) para Juli 
        validarCampos(codigo, nombre, descripcion, codigoCompetencia, nroOrden);

        Competencia competencia = competenciaDAO.findByCodigo(codigoCompetencia)
            .orElseThrow(() -> new IllegalArgumentException("No existe la competencia con código: " + codigoCompetencia));

        validarUnicidad(codigo, nombre, codigoCompetencia, nroOrden);

        Factor factor = new Factor();
        factor.setCodigo(codigo);
        factor.setNombre(nombre);
        factor.setDescripcion(descripcion);
        factor.setNroOrden(nroOrden);
        factor.setCompetencia(competencia);
        factor.setActivo(true);

        factorDAO.guardar(factor);

    } 

    private void validarCampos(
        String codigo,
        String nombre,
        String descripcion,
        String codigoCompetencia,
        Integer nroOrden)
        {
            
            record ReglaTexto(String valor, String campo, int max) {}

            List<ReglaTexto> reglas = List.of(
                new ReglaTexto(codigo, "El código", 20),
                new ReglaTexto(nombre, "El nombre", 100),
                new ReglaTexto(descripcion, "La descripción", 255),
                new ReglaTexto(codigoCompetencia, "El código de competencia", 20)
            );

            List<String> errores = new ArrayList<>();

            for(ReglaTexto regla : reglas){
                if(regla.valor() == null || regla.valor().isBlank()){
                    errores.add(regla.campo() + " no puede ser nulo o vacío.");

                } else if(regla.valor().length() > regla.max()){
                    errores.add(regla.campo() + " no puede superar los " + regla.max() + " caracteres.");
                }
            }

            if(nroOrden == null || nroOrden <= 0){
                errores.add("El número de orden debe ser un entero positivo.");
            }

            if(!errores.isEmpty()){
                throw new IllegalArgumentException(String.join(" ", errores));
            }
        }
    
    private void validarUnicidad(String codigo, String nombre, String codigoCompetencia, Integer nroOrden){

        if(factorDAO.existeFactorConCodigo(codigo)){
            throw new IllegalArgumentException("Ya existe un factor con el código: " + codigo);
        }

        if(factorDAO.existeFactorConNombre(nombre)){
            throw new IllegalArgumentException("Ya existe un factor con el nombre: " + nombre);
        }

        if(factorDAO.existeNroOrdenEnCompetencia(codigoCompetencia, nroOrden)){
            throw new IllegalArgumentException("Ya existe un factor con el número de orden: " + nroOrden + " en la competencia: " + codigoCompetencia);
        }
    }
    
    private String normalizar(String valor){
        return valor == null ? null : valor.strip().toUpperCase(Locale.ROOT);
    }    
}
