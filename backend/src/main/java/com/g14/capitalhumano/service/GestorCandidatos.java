package com.g14.capitalhumano.service;

import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.g14.capitalhumano.dao.ICandidatoDAO;
import com.g14.capitalhumano.dto.ResultadoImportacionDTO;
import com.g14.capitalhumano.entity.Candidato;
import com.g14.capitalhumano.exception.ImportacionInvalidaException;
import com.g14.capitalhumano.service.importacion.ICandidatoImportador;

import lombok.RequiredArgsConstructor;

/**
 * Lógica de negocio de candidatos. Hoy cubre la importación desde el sistema
 * de gestión de candidatos y CV (CU006).
 * <p>
 * No sabe nada de HTTP ni del formato del archivo: recibe el contenido, se lo
 * pasa al {@link ICandidatoImportador} para que lo traduzca a candidatos y
 * aplica las reglas de negocio sobre la base de datos a través del DAO.
 */
@Service
@RequiredArgsConstructor
public class GestorCandidatos {

    private final ICandidatoDAO candidatoDAO;
    private final ICandidatoImportador importador;

    /**
     * Importa los candidatos del archivo. La clave de cada fila es el número
     * de candidato, y según su estado en el archivo y en la base:
     * <ul>
     *   <li>No existe y no está eliminado: se <strong>crea</strong>.</li>
     *   <li>Existe y no está eliminado: se <strong>actualizan</strong> sus datos
     *       (si estaba dado de baja, se lo reactiva).</li>
     *   <li>Existe y viene eliminado: se le da de <strong>baja</strong> lógica.</li>
     *   <li>No existe y viene eliminado, o ya estaba dado de baja: no hay nada
     *       que hacer y no se cuenta.</li>
     * </ul>
     * La operación es todo o nada: primero se valida todo (sin escribir) y
     * recién después se modifica la base, dentro de una sola transacción.
     *
     * @param archivo contenido del archivo a importar
     * @return cantidad de candidatos creados, actualizados y eliminados
     * @throws ImportacionInvalidaException si el archivo tiene errores o si un
     *         documento ya pertenece a otro candidato; no se modifica nada
     */
    @Transactional
    public ResultadoImportacionDTO importarCandidatos(InputStream archivo) {
        List<Candidato> delArchivo = importador.importar(archivo);

        validarDocumentosContraLaBase(delArchivo);

        int creados = 0;
        int actualizados = 0;
        int eliminados = 0;

        for (Candidato fila : delArchivo) {
            Optional<Candidato> existente = candidatoDAO.findById(fila.getNroCandidato());

            if (existente.isEmpty()) {
                if (!estaEliminado(fila)) {
                    candidatoDAO.guardar(fila);
                    creados++;
                }
            } else if (estaEliminado(fila)) {
                if (!estaEliminado(existente.get())) {
                    candidatoDAO.eliminarLogico(fila.getNroCandidato());
                    eliminados++;
                }
            } else {
                copiarDatos(fila, existente.get());
                candidatoDAO.actualizar(existente.get());
                actualizados++;
            }
        }

        return ResultadoImportacionDTO.builder()
                .cantidadCreados(creados)
                .cantidadActualizados(actualizados)
                .cantidadEliminados(eliminados)
                .build();
    }

    /**
     * Un candidato vigente no puede quedar con un documento que ya tiene otro
     * candidato vigente de la base, porque el ingreso al cuestionario se
     * hace por documento y sería ambiguo. Si el titular actual del documento
     * también figura en el archivo no hay conflicto: su propia fila lo va a
     * cambiar de documento o darlo de baja, y el archivo ya se controló en
     * el adaptador para que no tenga dos vigentes con el mismo documento.
     */
    private void validarDocumentosContraLaBase(List<Candidato> delArchivo) {
        Set<Integer> numerosEnElArchivo = delArchivo.stream()
                .map(Candidato::getNroCandidato)
                .collect(Collectors.toSet());
        List<String> errores = new ArrayList<>();

        for (Candidato fila : delArchivo) {
            if (estaEliminado(fila)) {
                continue;
            }
            candidatoDAO.buscarPorDocumento(fila.getTipoDocumento(), fila.getNroDocumento())
                    .filter(titular -> !titular.getNroCandidato().equals(fila.getNroCandidato()))
                    .filter(titular -> !numerosEnElArchivo.contains(titular.getNroCandidato()))
                    .ifPresent(titular -> errores.add("El candidato " + fila.getNroCandidato()
                            + " tiene el documento " + fila.getTipoDocumento() + " " + fila.getNroDocumento()
                            + ", que ya pertenece al candidato " + titular.getNroCandidato()
                            + " (que no figura en el archivo)."));
        }

        if (!errores.isEmpty()) {
            throw new ImportacionInvalidaException(errores);
        }
    }

    /**
     * El archivo es la fuente de verdad: los datos del archivo reemplazan a
     * los de la base, incluidos los opcionales que vengan vacíos.
     */
    private void copiarDatos(Candidato origen, Candidato destino) {
        destino.setApellido(origen.getApellido());
        destino.setNombre(origen.getNombre());
        destino.setNroDocumento(origen.getNroDocumento());
        destino.setTipoDocumento(origen.getTipoDocumento());
        destino.setFechaNacimiento(origen.getFechaNacimiento());
        destino.setGenero(origen.getGenero());
        destino.setNacionalidad(origen.getNacionalidad());
        destino.setEmail(origen.getEmail());
        destino.setEscolaridad(origen.getEscolaridad());
        destino.setEliminado(false);
    }

    private boolean estaEliminado(Candidato candidato) {
        return Boolean.TRUE.equals(candidato.getEliminado());
    }
}
