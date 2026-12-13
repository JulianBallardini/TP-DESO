package com.g14.capitalhumano.service.importacion;

import java.io.InputStream;
import java.util.List;

import com.g14.capitalhumano.entity.Candidato;
import com.g14.capitalhumano.exception.ImportacionInvalidaException;

/**
 * Puerto de entrada de la importación de candidatos (CU006).
 * <p>
 * Define <em>qué</em> necesita el gestor (una lista de candidatos) sin
 * depender de <em>cómo</em> viene el archivo del sistema de gestión de
 * candidatos y CV. Hoy existe una única implementación, para CSV
 * ({@link CandidatoCSVAdapter}); si mañana el origen fuera otro formato,
 * se agrega otro adaptador y el gestor no cambia.
 */
public interface ICandidatoImportador {

    /**
     * Lee el archivo y lo convierte en candidatos del dominio. No guarda
     * nada: solo traduce y valida.
     *
     * @param archivo contenido del archivo a importar
     * @return los candidatos del archivo, en el mismo orden; cada uno trae
     *         su marca {@code eliminado} tal como figura en el archivo
     * @throws ImportacionInvalidaException si el archivo tiene errores de
     *         formato o de contenido; en ese caso no se devuelve ningún candidato
     */
    List<Candidato> importar(InputStream archivo);
}
