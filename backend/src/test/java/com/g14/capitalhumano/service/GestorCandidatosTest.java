package com.g14.capitalhumano.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.g14.capitalhumano.dao.ICandidatoDAO;
import com.g14.capitalhumano.dto.ResultadoImportacionDTO;
import com.g14.capitalhumano.entity.Candidato;
import com.g14.capitalhumano.entity.Genero;
import com.g14.capitalhumano.entity.TipoDocumento;
import com.g14.capitalhumano.exception.ImportacionInvalidaException;
import com.g14.capitalhumano.service.importacion.ICandidatoImportador;

/**
 * Pruebas del gestor de candidatos (CU006 - Importar candidatos). El DAO y el
 * importador son mocks: acá se prueban las reglas de negocio, no el formato
 * del CSV (eso lo cubre {@code CandidatoCSVAdapterTest}) ni la base de datos
 * (eso lo cubre {@code CandidatoRepositoryEscrituraTest}).
 * <p>
 * Los datos de la "base" se declaran con los métodos {@code enLaBase...} y
 * {@code documento...}. Usan {@code doReturn(...).when(...)} porque Mockito, en
 * su modo estricto, no admite stubbear el mismo método varias veces con
 * {@code when(...)} (ver "Strict stubbing argument mismatch").
 */
@ExtendWith(MockitoExtension.class)
class GestorCandidatosTest {

    @Mock
    private ICandidatoDAO candidatoDAO;

    @Mock
    private ICandidatoImportador importador;

    @InjectMocks
    private GestorCandidatos gestorCandidatos;

    private final InputStream archivo = new ByteArrayInputStream(new byte[0]);

    // ---------------------------------------------------------------
    // Reglas por fila: crear, actualizar, reactivar, dar de baja, ignorar
    // ---------------------------------------------------------------

    @Test
    void importarCandidatos_candidatoNuevoVigente_loGuardaYLoCuentaComoCreado() {
        Candidato nuevo = candidato(10, "100", false);
        elArchivoTrae(nuevo);

        ResultadoImportacionDTO resultado = gestorCandidatos.importarCandidatos(archivo);

        verify(candidatoDAO).guardar(nuevo);
        verify(candidatoDAO, never()).actualizar(any());
        verify(candidatoDAO, never()).eliminarLogico(any());
        assertEstadistica(resultado, 1, 0, 0);
    }

    @Test
    void importarCandidatos_candidatoExistenteVigente_actualizaSusDatos() {
        Candidato enBase = candidato(1, "100", false);
        enBase.setApellido("VIEJO");
        enBase.setEmail("viejo@mail.com");
        Candidato delArchivo = candidato(1, "100", false);
        delArchivo.setApellido("NUEVO");
        delArchivo.setEmail(null);
        delArchivo.setGenero(Genero.H);
        delArchivo.setFechaNacimiento(LocalDate.of(1985, 3, 4));
        elArchivoTrae(delArchivo);
        enLaBaseExiste(enBase);

        ResultadoImportacionDTO resultado = gestorCandidatos.importarCandidatos(archivo);

        verify(candidatoDAO).actualizar(enBase);
        verify(candidatoDAO, never()).guardar(any());
        assertThat(enBase.getApellido()).isEqualTo("NUEVO");
        assertThat(enBase.getEmail()).isNull(); // el archivo es la fuente de verdad
        assertThat(enBase.getGenero()).isEqualTo(Genero.H);
        assertThat(enBase.getFechaNacimiento()).isEqualTo(LocalDate.of(1985, 3, 4));
        assertEstadistica(resultado, 0, 1, 0);
    }

    @Test
    void importarCandidatos_candidatoDadoDeBajaQueVuelveVigente_loReactivaYCuentaComoActualizado() {
        Candidato enBase = candidato(1, "100", true);
        elArchivoTrae(candidato(1, "100", false));
        enLaBaseExiste(enBase);

        ResultadoImportacionDTO resultado = gestorCandidatos.importarCandidatos(archivo);

        assertThat(enBase.getEliminado()).isFalse();
        verify(candidatoDAO).actualizar(enBase);
        assertEstadistica(resultado, 0, 1, 0);
    }

    @Test
    void importarCandidatos_candidatoExistenteQueVieneEliminado_loDaDeBajaLogica() {
        elArchivoTrae(candidato(1, "100", true));
        enLaBaseExiste(candidato(1, "100", false));

        ResultadoImportacionDTO resultado = gestorCandidatos.importarCandidatos(archivo);

        verify(candidatoDAO).eliminarLogico(1);
        verify(candidatoDAO, never()).actualizar(any());
        verify(candidatoDAO, never()).guardar(any());
        assertEstadistica(resultado, 0, 0, 1);
    }

    @Test
    void importarCandidatos_candidatoYaDadoDeBajaQueVieneEliminado_noHaceNadaNiLoCuenta() {
        elArchivoTrae(candidato(1, "100", true));
        enLaBaseExiste(candidato(1, "100", true));

        ResultadoImportacionDTO resultado = gestorCandidatos.importarCandidatos(archivo);

        verify(candidatoDAO, never()).eliminarLogico(any());
        verify(candidatoDAO, never()).actualizar(any());
        verify(candidatoDAO, never()).guardar(any());
        assertEstadistica(resultado, 0, 0, 0);
    }

    @Test
    void importarCandidatos_candidatoNuevoQueVieneEliminado_loIgnoraYNoValidaSuDocumento() {
        elArchivoTrae(candidato(12, "100", true));

        ResultadoImportacionDTO resultado = gestorCandidatos.importarCandidatos(archivo);

        verify(candidatoDAO, never()).guardar(any());
        verify(candidatoDAO, never()).buscarPorDocumento(any(), any());
        assertEstadistica(resultado, 0, 0, 0);
    }

    @Test
    void importarCandidatos_archivoMixto_calculaLaEstadisticaDeCadaTipo() {
        elArchivoTrae(
                candidato(10, "10", false),   // nuevo -> creado
                candidato(11, "11", false),   // nuevo -> creado
                candidato(1, "1", false),     // existente -> actualizado
                candidato(2, "2", true),      // existente -> eliminado
                candidato(12, "12", true));   // nuevo eliminado -> se ignora
        enLaBaseExiste(candidato(1, "1", false));
        enLaBaseExiste(candidato(2, "2", false));
        enLaBaseNoExiste(10);
        enLaBaseNoExiste(11);
        enLaBaseNoExiste(12);

        ResultadoImportacionDTO resultado = gestorCandidatos.importarCandidatos(archivo);

        assertEstadistica(resultado, 2, 1, 1);
    }

    @Test
    void importarCandidatos_archivoSinCandidatos_devuelveCerosSinTocarLaBase() {
        elArchivoTrae();

        ResultadoImportacionDTO resultado = gestorCandidatos.importarCandidatos(archivo);

        assertEstadistica(resultado, 0, 0, 0);
        verifyNoInteractions(candidatoDAO);
    }

    // ---------------------------------------------------------------
    // Rechazos: no se escribe nada
    // ---------------------------------------------------------------

    @Test
    void importarCandidatos_documentoDeOtroCandidatoVigenteDeLaBase_rechazaTodoSinEscribir() {
        Candidato conConflicto = candidato(5, "100", false);
        Candidato valido = candidato(6, "200", false);
        elArchivoTrae(valido, conConflicto);
        documentoLibre("200");
        documentoDeTitular(candidato(9, "100", false));

        assertThatThrownBy(() -> gestorCandidatos.importarCandidatos(archivo))
                .isInstanceOf(ImportacionInvalidaException.class)
                .satisfies(e -> assertThat(((ImportacionInvalidaException) e).getErrores())
                        .anyMatch(m -> m.contains("candidato 5") && m.contains("DNI 100")
                                && m.contains("candidato 9")));

        // El candidato 6 era válido, pero como el archivo se rechaza no se guarda tampoco.
        verify(candidatoDAO, never()).guardar(any());
        verify(candidatoDAO, never()).actualizar(any());
        verify(candidatoDAO, never()).eliminarLogico(any());
    }

    @Test
    void importarCandidatos_archivoInvalido_propagaElErrorSinTocarLaBase() {
        when(importador.importar(archivo))
                .thenThrow(new ImportacionInvalidaException(List.of("Línea 2: algo está mal.")));

        assertThatThrownBy(() -> gestorCandidatos.importarCandidatos(archivo))
                .isInstanceOf(ImportacionInvalidaException.class)
                .satisfies(e -> assertThat(((ImportacionInvalidaException) e).getErrores())
                        .containsExactly("Línea 2: algo está mal."));

        verifyNoInteractions(candidatoDAO);
    }

    // ---------------------------------------------------------------
    // El documento no es conflicto cuando su titular lo libera o es el mismo
    // ---------------------------------------------------------------

    @Test
    void importarCandidatos_documentoDeTitularQueTambienFiguraEnElArchivo_noEsConflicto() {
        // El candidato 9 tiene el documento 100 en la base, pero el archivo le cambia
        // el documento a 200 y le da el 100 al nuevo candidato 5.
        Candidato titular = candidato(9, "100", false);
        elArchivoTrae(candidato(5, "100", false), candidato(9, "200", false));
        documentoDeTitular(titular);
        documentoLibre("200");
        enLaBaseNoExiste(5);
        enLaBaseExiste(titular);

        ResultadoImportacionDTO resultado = gestorCandidatos.importarCandidatos(archivo);

        verify(candidatoDAO).guardar(any(Candidato.class));
        assertThat(titular.getNroDocumento()).isEqualTo("200");
        assertEstadistica(resultado, 1, 1, 0);
    }

    @Test
    void importarCandidatos_documentoQueYaEsDelMismoCandidato_noEsConflicto() {
        Candidato enBase = candidato(1, "100", false);
        elArchivoTrae(candidato(1, "100", false));
        documentoDeTitular(enBase);
        enLaBaseExiste(enBase);

        ResultadoImportacionDTO resultado = gestorCandidatos.importarCandidatos(archivo);

        assertEstadistica(resultado, 0, 1, 0);
    }

    // ---------------------------------------------------------------
    // Auxiliares
    // ---------------------------------------------------------------

    /** Lo que el importador entrega al gestor, ya traducido del archivo. */
    private void elArchivoTrae(Candidato... candidatos) {
        when(importador.importar(archivo)).thenReturn(List.of(candidatos));
    }

    private void enLaBaseExiste(Candidato candidato) {
        doReturn(Optional.of(candidato)).when(candidatoDAO).findById(candidato.getNroCandidato());
    }

    private void enLaBaseNoExiste(int nroCandidato) {
        doReturn(Optional.empty()).when(candidatoDAO).findById(nroCandidato);
    }

    /** El documento lo tiene, vigente en la base, ese candidato. */
    private void documentoDeTitular(Candidato titular) {
        doReturn(Optional.of(titular)).when(candidatoDAO)
                .buscarPorDocumento(titular.getTipoDocumento(), titular.getNroDocumento());
    }

    /** Ningún candidato vigente de la base tiene ese DNI. */
    private void documentoLibre(String nroDocumento) {
        doReturn(Optional.empty()).when(candidatoDAO).buscarPorDocumento(TipoDocumento.DNI, nroDocumento);
    }

    private void assertEstadistica(ResultadoImportacionDTO resultado, int creados, int actualizados, int eliminados) {
        assertThat(resultado.getCantidadCreados()).isEqualTo(creados);
        assertThat(resultado.getCantidadActualizados()).isEqualTo(actualizados);
        assertThat(resultado.getCantidadEliminados()).isEqualTo(eliminados);
    }

    private Candidato candidato(int nroCandidato, String nroDocumento, boolean eliminado) {
        return Candidato.builder()
                .nroCandidato(nroCandidato)
                .apellido("APELLIDO")
                .nombre("NOMBRE")
                .nroDocumento(nroDocumento)
                .tipoDocumento(TipoDocumento.DNI)
                .eliminado(eliminado)
                .build();
    }
}
