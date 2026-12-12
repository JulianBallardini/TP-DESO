package com.g14.capitalhumano.controller;

import java.io.IOException;
import java.io.InputStream;
import java.util.List;
import java.util.Locale;

import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.g14.capitalhumano.dto.ResultadoImportacionDTO;
import com.g14.capitalhumano.exception.ImportacionInvalidaException;
import com.g14.capitalhumano.service.GestorCandidatos;

import lombok.RequiredArgsConstructor;

/**
 * Endpoints de candidatos. Solo se ocupa de lo propio de HTTP (recibir el
 * archivo y comprobar que haya uno); la lógica está en {@link GestorCandidatos}.
 */
@RestController
@RequestMapping("/api/candidatos")
@RequiredArgsConstructor
public class CandidatoController {

    private final GestorCandidatos gestorCandidatos;

    /**
     * CU006 - Importar candidatos. Recibe el CSV como {@code multipart/form-data}
     * en el campo {@code archivo} y devuelve la cantidad de candidatos creados,
     * actualizados y eliminados.
     */
    @PostMapping(value = "/importar", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResultadoImportacionDTO importarCandidatos(@RequestParam("archivo") MultipartFile archivo)
            throws IOException {

        if (archivo.isEmpty()) {
            throw new ImportacionInvalidaException(List.of("Debe seleccionar un archivo CSV para importar."));
        }
        String nombre = archivo.getOriginalFilename();
        if (nombre == null || !nombre.toLowerCase(Locale.ROOT).endsWith(".csv")) {
            throw new ImportacionInvalidaException(List.of("El archivo debe ser un CSV (extensión .csv)."));
        }

        try (InputStream contenido = archivo.getInputStream()) {
            return gestorCandidatos.importarCandidatos(contenido);
        }
    }
}
