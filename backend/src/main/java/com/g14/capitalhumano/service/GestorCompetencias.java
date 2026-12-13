package com.g14.capitalhumano.service;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.g14.capitalhumano.dao.ICompetenciaDAO;
import com.g14.capitalhumano.dto.CompetenciaDTO;
import com.g14.capitalhumano.entity.Competencia;
import com.g14.capitalhumano.exception.CompetenciaDuplicadaException;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class GestorCompetencias {

    private static final int MAX_CODIGO = 20;
    private static final int MAX_NOMBRE = 100;
    private static final int MAX_DESCRIPCION = 255;

    private final ICompetenciaDAO competenciaDAO;

    @Transactional(readOnly = true)
    public List<CompetenciaDTO> buscarCompetencias(String nombre) {
        String filtro = (nombre == null || nombre.isBlank()) ? null : nombre.trim();

        return competenciaDAO.buscar(filtro).stream()
                .map(this::mapToDTO)
                .toList();
    }

    @Transactional
    public CompetenciaDTO altaCompetencia(CompetenciaDTO dto) {
        validarCompetencia(dto);

        String codigo = dto.getCodigo().trim().toUpperCase(Locale.ROOT);
        String nombre = dto.getNombre().trim().toUpperCase(Locale.ROOT);
        String descripcion = dto.getDescripcion().trim().toUpperCase(Locale.ROOT);

        boolean existeCodigo = competenciaDAO.existePorCodigo(codigo);
        boolean existeNombre = competenciaDAO.existePorNombre(nombre);

        if (existeCodigo && existeNombre) {
            throw new CompetenciaDuplicadaException("codigo y nombre", codigo + " / " + nombre);
        }
        if (existeCodigo) {
            throw new CompetenciaDuplicadaException("codigo", codigo);
        }
        if (existeNombre) {
            throw new CompetenciaDuplicadaException("nombre", nombre);
        }

        Competencia nuevaCompetencia = new Competencia();
        nuevaCompetencia.setCodigo(codigo);
        nuevaCompetencia.setNombre(nombre);
        nuevaCompetencia.setDescripcion(descripcion);
        nuevaCompetencia.setActivo(dto.getActivo() != null ? dto.getActivo() : true);

        competenciaDAO.guardar(nuevaCompetencia);
        return mapToDTO(nuevaCompetencia);
    }

    @Transactional
    public void modificarCompetencia(CompetenciaDTO dto) {
        validarCompetencia(dto);

        String codigo = dto.getCodigo().trim().toUpperCase(Locale.ROOT);
        String nombre = dto.getNombre().trim().toUpperCase(Locale.ROOT);
        String descripcion = dto.getDescripcion().trim().toUpperCase(Locale.ROOT);

        Competencia existente = obtenerCompetenciaActiva(codigo);

        if (competenciaDAO.existePorNombreExcluyendoCodigo(nombre, codigo)) {
            throw new CompetenciaDuplicadaException("nombre", nombre);
        }

        existente.setNombre(nombre);
        existente.setDescripcion(descripcion);

        competenciaDAO.actualizar(existente);
    }

    @Transactional
    public void bajaCompetencia(String codigo) {
        String codigoNorm = normalizarCodigo(codigo);
        obtenerCompetenciaActiva(codigoNorm);

        if (competenciaDAO.validarEnUso(codigoNorm)) {
            throw new IllegalArgumentException(
                    "La competencia " + codigoNorm + " está en uso y no puede eliminarse.");
        }

        competenciaDAO.eliminarLogico(codigoNorm);
    }

    @Transactional(readOnly = true)
    public boolean validarCompetenciaEnUso(String codigo) {
        String codigoNorm = normalizarCodigo(codigo);
        obtenerCompetenciaActiva(codigoNorm);
        return competenciaDAO.validarEnUso(codigoNorm);
    }

    private Competencia obtenerCompetenciaActiva(String codigoNorm) {
        return competenciaDAO.findByCodigo(codigoNorm)
                .orElseThrow(() -> new IllegalArgumentException(
                        "No existe una competencia activa con el código " + codigoNorm + "."));
    }

    private String normalizarCodigo(String codigo) {
        if (codigo == null || codigo.isBlank()) {
            throw new IllegalArgumentException("Debe ingresar un código de competencia.");
        }
        return codigo.trim().toUpperCase(Locale.ROOT);
    }

    private CompetenciaDTO mapToDTO(Competencia competencia) {
        return CompetenciaDTO.builder()
                .codigo(competencia.getCodigo())
                .activo(competencia.getActivo())
                .descripcion(competencia.getDescripcion())
                .nombre(competencia.getNombre())
                .build();
    }

    private void validarCompetencia(CompetenciaDTO competencia) {
        if (competencia == null) {
            throw new IllegalArgumentException("Se debe enviar una competencia.");
        }

        List<String> errores = new ArrayList<>();

        if (competencia.getCodigo() == null || competencia.getCodigo().isBlank()) {
            errores.add("La competencia debe tener un código.");
        } else if (competencia.getCodigo().trim().length() > MAX_CODIGO) {
            errores.add("El código de la competencia no puede superar los " + MAX_CODIGO + " caracteres.");
        }

        if (competencia.getNombre() == null || competencia.getNombre().isBlank()) {
            errores.add("La competencia debe tener un nombre.");
        } else if (competencia.getNombre().trim().length() > MAX_NOMBRE) {
            errores.add("El nombre de la competencia no puede superar los " + MAX_NOMBRE + " caracteres.");
        }

        if (competencia.getDescripcion() == null || competencia.getDescripcion().isBlank()) {
            errores.add("La competencia debe tener una descripción.");
        } else if (competencia.getDescripcion().trim().length() > MAX_DESCRIPCION) {
            errores.add("La descripción de la competencia no puede superar los " + MAX_DESCRIPCION + " caracteres.");
        }

        if (!errores.isEmpty()) {
            throw new IllegalArgumentException(String.join("\n", errores));
        }
    }
}
