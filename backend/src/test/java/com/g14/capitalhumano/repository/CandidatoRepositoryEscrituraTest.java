package com.g14.capitalhumano.repository;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;

import java.time.LocalDate;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import com.g14.capitalhumano.dao.ICandidatoDAO;
import com.g14.capitalhumano.entity.Candidato;
import com.g14.capitalhumano.entity.Genero;
import com.g14.capitalhumano.entity.TipoDocumento;

import jakarta.persistence.EntityManager;

/**
 * Pruebas de escritura de {@link ICandidatoDAO} usadas por el CU006
 * (Importar candidatos): guardar, actualizar y baja logica.
 * <p>
 * Cada prueba hace flush + clear antes de leer, para comprobar lo que quedo
 * guardado en la base y no lo que esta en la cache de Hibernate. La
 * transaccion se revierte al terminar, asi que no ensucia los datos.
 */
@SpringBootTest
@Transactional
class CandidatoRepositoryEscrituraTest {

    private static final String APELLIDO = "PRUEBA IMPORT";

    @Autowired private ICandidatoDAO candidatos;
    @Autowired private EntityManager entityManager;

    @Test
    void cu006_guardar_persisteTodosLosCamposDelCandidato() {
        candidatos.guardar(candidato(990101, "ANA", false));
        recargar();

        Candidato leido = candidatos.findById(990101).orElseThrow();

        assertThat(leido.getApellido()).isEqualTo(APELLIDO);
        assertThat(leido.getNombre()).isEqualTo("ANA");
        assertThat(leido.getNroDocumento()).isEqualTo("990101");
        assertThat(leido.getTipoDocumento()).isEqualTo(TipoDocumento.DNI);
        assertThat(leido.getFechaNacimiento()).isEqualTo(LocalDate.of(1990, 5, 20));
        assertThat(leido.getGenero()).isEqualTo(Genero.M);
        assertThat(leido.getNacionalidad()).isEqualTo("ARGENTINA");
        assertThat(leido.getEmail()).isEqualTo("ana@mail.com");
        assertThat(leido.getEscolaridad()).isEqualTo("UNIVERSITARIO");
        assertThat(leido.getEliminado()).isFalse();
    }

    @Test
    void cu006_actualizar_modificaLosDatosDelCandidatoExistente() {
        candidatos.guardar(candidato(990102, "ANA", false));
        recargar();

        // Objeto separado de la sesion, como el que armaria el importador desde el CSV
        Candidato conCambios = candidato(990102, "ANA MARIA", false);
        conCambios.setEmail("nuevo@mail.com");
        candidatos.actualizar(conCambios);
        recargar();

        Candidato leido = candidatos.findById(990102).orElseThrow();
        assertThat(leido.getNombre()).isEqualTo("ANA MARIA");
        assertThat(leido.getEmail()).isEqualTo("nuevo@mail.com");
    }

    @Test
    void cu006_actualizar_conEliminadoFalseReactivaAlCandidatoDadoDeBaja() {
        candidatos.guardar(candidato(990103, "BETO", true));
        recargar();
        assertThat(candidatos.buscar(APELLIDO, "BETO", null)).isEmpty();

        candidatos.actualizar(candidato(990103, "BETO", false));
        recargar();

        assertThat(candidatos.findById(990103).orElseThrow().getEliminado()).isFalse();
        assertThat(candidatos.buscar(APELLIDO, "BETO", null))
                .extracting(Candidato::getNroCandidato).containsExactly(990103);
    }

    @Test
    void cu006_eliminarLogico_marcaEliminadoYLoOcultaDeLaBusquedaSinBorrarLaFila() {
        candidatos.guardar(candidato(990104, "CARLA", false));
        recargar();
        assertThat(candidatos.buscar(APELLIDO, "CARLA", null)).hasSize(1);

        candidatos.eliminarLogico(990104);
        recargar();

        assertThat(candidatos.buscar(APELLIDO, "CARLA", null)).isEmpty();
        // La fila sigue existiendo: findById no filtra por eliminado
        assertThat(candidatos.findById(990104)).isPresent();
        assertThat(candidatos.findById(990104).orElseThrow().getEliminado()).isTrue();
    }

    @Test
    void cu006_eliminarLogico_sobreNumeroInexistenteNoHaceNadaNiFalla() {
        assertThatCode(() -> candidatos.eliminarLogico(990199)).doesNotThrowAnyException();
        assertThat(candidatos.findById(990199)).isEmpty();
    }

    /** Escribe en la base lo pendiente y vacia la cache para releer desde PostgreSQL. */
    private void recargar() {
        entityManager.flush();
        entityManager.clear();
    }

    private Candidato candidato(int numero, String nombre, boolean eliminado) {
        return Candidato.builder()
                .nroCandidato(numero)
                .apellido(APELLIDO)
                .nombre(nombre)
                .nroDocumento(Integer.toString(numero))
                .tipoDocumento(TipoDocumento.DNI)
                .fechaNacimiento(LocalDate.of(1990, 5, 20))
                .genero(Genero.M)
                .nacionalidad("ARGENTINA")
                .email("ana@mail.com")
                .escolaridad("UNIVERSITARIO")
                .eliminado(eliminado)
                .build();
    }
}
