package com.g14.capitalhumano.service.importacion;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.io.ByteArrayInputStream;
import java.nio.charset.Charset;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.List;

import org.junit.jupiter.api.Test;

import com.g14.capitalhumano.entity.Candidato;
import com.g14.capitalhumano.entity.Genero;
import com.g14.capitalhumano.entity.TipoDocumento;
import com.g14.capitalhumano.exception.ImportacionInvalidaException;

/**
 * Pruebas unitarias de {@link CandidatoCSVAdapter} (CU006 - Importar
 * candidatos). No usan Spring ni base de datos: el adaptador solo traduce un
 * CSV a candidatos, así que alcanza con pasarle texto.
 * <p>
 * Siguen el criterio del resto de los tests del grupo: casos válidos e
 * inválidos, y límites (justo en el máximo y uno más).
 */
class CandidatoCSVAdapterTest {

    private static final String ENCABEZADO =
            "Nro candidato;Apellido;Nombre;Nro documento;Tipo documento;"
            + "Fecha de nacimiento;Género;Nacionalidad;Email;Escolaridad;Eliminado";

    private static final String FILA_VALIDA =
            "1001;LOPEZ;ANDREA;30111222;DNI;1990-05-20;M;ARGENTINA;a@mail.com;UNIVERSITARIO;False";

    private final CandidatoCSVAdapter adaptador = new CandidatoCSVAdapter();

    // ---------------------------------------------------------------
    // Casos válidos
    // ---------------------------------------------------------------

    @Test
    void cu006_importar_filaValida_mapeaTodosLosCampos() {
        List<Candidato> candidatos = importar(ENCABEZADO + "\n" + FILA_VALIDA);

        assertThat(candidatos).hasSize(1);
        Candidato c = candidatos.get(0);
        assertThat(c.getNroCandidato()).isEqualTo(1001);
        assertThat(c.getApellido()).isEqualTo("LOPEZ");
        assertThat(c.getNombre()).isEqualTo("ANDREA");
        assertThat(c.getNroDocumento()).isEqualTo("30111222");
        assertThat(c.getTipoDocumento()).isEqualTo(TipoDocumento.DNI);
        assertThat(c.getFechaNacimiento()).isEqualTo(LocalDate.of(1990, 5, 20));
        assertThat(c.getGenero()).isEqualTo(Genero.M);
        assertThat(c.getNacionalidad()).isEqualTo("ARGENTINA");
        assertThat(c.getEmail()).isEqualTo("a@mail.com");
        assertThat(c.getEscolaridad()).isEqualTo("UNIVERSITARIO");
        assertThat(c.getEliminado()).isFalse();
    }

    @Test
    void cu006_importar_apellidoYNombreEnMinuscula_losPasaAMayuscula() {
        Candidato c = importar(ENCABEZADO + "\n1;lopez;andrea;1;DNI;;;;;;").get(0);

        assertThat(c.getApellido()).isEqualTo("LOPEZ");
        assertThat(c.getNombre()).isEqualTo("ANDREA");
    }

    @Test
    void cu006_importar_columnasEnOtroOrdenYEncabezadoConTildesYMayusculas_ubicaPorNombre() {
        String encabezado = "ELIMINADO;GENERO;  nro   DOCUMENTO ;Tipo Documento;Apellido;Nombre;"
                + "NRO CANDIDATO;Escolaridad;Email;Nacionalidad;Fecha de Nacimiento";

        Candidato c = importar(encabezado + "\nTrue;H;555;LE;PEREZ;JUAN;7;SEC;x@y.com;ARG;2000-01-02").get(0);

        assertThat(c.getNroCandidato()).isEqualTo(7);
        assertThat(c.getTipoDocumento()).isEqualTo(TipoDocumento.LE);
        assertThat(c.getGenero()).isEqualTo(Genero.H);
        assertThat(c.getEliminado()).isTrue();
    }

    @Test
    void cu006_importar_archivoConMarcaBomUtf8_laIgnora() {
        assertThat(importar("\uFEFF" + ENCABEZADO + "\n" + FILA_VALIDA)).hasSize(1);
    }

    @Test
    void cu006_importar_saltosDeLineaWindowsYLineasEnBlanco_lasIgnora() {
        assertThat(importar(ENCABEZADO + "\r\n\r\n" + FILA_VALIDA + "\r\n   \r\n")).hasSize(1);
    }

    @Test
    void cu006_importar_archivoGuardadoComoWindows1252_leeLasTildesDelEncabezado() {
        byte[] bytes = (ENCABEZADO + "\n" + FILA_VALIDA).getBytes(Charset.forName("windows-1252"));

        List<Candidato> candidatos = adaptador.importar(new ByteArrayInputStream(bytes));

        assertThat(candidatos).hasSize(1);
    }

    @Test
    void cu006_importar_soloEncabezado_devuelveListaVacia() {
        assertThat(importar(ENCABEZADO)).isEmpty();
    }

    @Test
    void cu006_importar_camposOpcionalesVacios_quedanEnNull() {
        Candidato c = importar(ENCABEZADO + "\n2;GOMEZ;LUIS;99;PP;;;;;;").get(0);

        assertThat(c.getFechaNacimiento()).isNull();
        assertThat(c.getGenero()).isNull();
        assertThat(c.getNacionalidad()).isNull();
        assertThat(c.getEmail()).isNull();
        assertThat(c.getEscolaridad()).isNull();
        assertThat(c.getEliminado()).isFalse();
    }

    @Test
    void cu006_importar_variasFilas_conservaElOrdenDelArchivo() {
        List<Candidato> candidatos = importar(ENCABEZADO + "\n" + fila(3, "C", "3")
                + "\n" + fila(1, "A", "1") + "\n" + fila(2, "B", "2"));

        assertThat(candidatos).extracting(Candidato::getNroCandidato).containsExactly(3, 1, 2);
    }

    @Test
    void cu006_importar_eliminadoTrueEnCualquierMayuscula_marcaEliminado() {
        assertThat(importar(ENCABEZADO + "\n2;A;B;1;DNI;;;;;;TRUE").get(0).getEliminado()).isTrue();
        assertThat(importar(ENCABEZADO + "\n2;A;B;1;DNI;;;;;;true").get(0).getEliminado()).isTrue();
    }

    // ---------------------------------------------------------------
    // Archivo o encabezado inválido
    // ---------------------------------------------------------------

    @Test
    void cu006_importar_archivoVacio_informaQueFaltaElEncabezado() {
        assertThat(erroresAlImportar("")).anyMatch(e -> e.contains("vacío"));
        assertThat(erroresAlImportar("  \n\n")).anyMatch(e -> e.contains("vacío"));
    }

    @Test
    void cu006_importar_faltanColumnas_informaCadaUnaDeLasFaltantes() {
        List<String> errores = erroresAlImportar("Nro candidato;Apellido\n1;X");

        assertThat(errores).hasSize(9);
        assertThat(errores).anyMatch(e -> e.contains("Falta la columna 'Género'"));
    }

    @Test
    void cu006_importar_archivoSeparadoPorComas_explicaQueDebeUsarPuntoYComa() {
        List<String> errores = erroresAlImportar(
                ENCABEZADO.replace(";", ",") + "\n" + FILA_VALIDA.replace(";", ","));

        assertThat(errores).hasSize(1);
        assertThat(errores.get(0)).contains("comas").contains("punto y coma");
    }

    @Test
    void cu006_importar_filaConMasColumnasQueElEncabezado_informaLaLinea() {
        List<String> errores = erroresAlImportar(ENCABEZADO + "\n" + FILA_VALIDA + ";extra");

        assertThat(errores).anyMatch(e -> e.contains("Línea 2") && e.contains("12 columnas") && e.contains("11"));
    }

    // ---------------------------------------------------------------
    // Valores inválidos: el mensaje indica línea, columna y motivo
    // ---------------------------------------------------------------

    @Test
    void cu006_importar_tipoDocumentoInvalido_informaLosValoresPermitidos() {
        List<String> errores = erroresAlImportar(ENCABEZADO + "\n" + FILA_VALIDA + "\n2;A;B;1;XX;;;;;;");

        assertThat(errores).anyMatch(e -> e.contains("Línea 3")
                && e.contains("Tipo documento") && e.contains("DNI, LE, LC, PP"));
    }

    @Test
    void cu006_importar_generoX_loRechazaPorqueElCuSoloAdmiteHyM() {
        List<String> errores = erroresAlImportar(ENCABEZADO + "\n2;A;B;1;DNI;;X;;;;");

        assertThat(errores).anyMatch(e -> e.contains("Línea 2") && e.contains("Género") && e.contains("H, M"));
    }

    @Test
    void cu006_importar_fechaConFormatoIncorrectoOInexistente_laRechaza() {
        assertThat(erroresAlImportar(ENCABEZADO + "\n2;A;B;1;DNI;20/05/1990;;;;;"))
                .anyMatch(e -> e.contains("Línea 2") && e.contains("aaaa-mm-dd"));
        assertThat(erroresAlImportar(ENCABEZADO + "\n2;A;B;1;DNI;1990-02-30;;;;;"))
                .anyMatch(e -> e.contains("Fecha de nacimiento"));
    }

    @Test
    void cu006_importar_eliminadoQueNoEsTrueNiFalse_loRechaza() {
        assertThat(erroresAlImportar(ENCABEZADO + "\n2;A;B;1;DNI;;;;;;quizas"))
                .anyMatch(e -> e.contains("Línea 2") && e.contains("True o False"));
    }

    @Test
    void cu006_importar_nroCandidatoNoNumericoCeroONegativo_loRechaza() {
        assertThat(erroresAlImportar(ENCABEZADO + "\nabc;A;B;1;DNI;;;;;;"))
                .anyMatch(e -> e.contains("Nro candidato") && e.contains("no es un número"));
        assertThat(erroresAlImportar(ENCABEZADO + "\n0;A;B;1;DNI;;;;;;"))
                .anyMatch(e -> e.contains("entero positivo"));
        assertThat(erroresAlImportar(ENCABEZADO + "\n-5;A;B;1;DNI;;;;;;"))
                .anyMatch(e -> e.contains("entero positivo"));
    }

    @Test
    void cu006_importar_filaConTodosLosObligatoriosVacios_informaCincoFaltantes() {
        assertThat(erroresAlImportar(ENCABEZADO + "\n;;;;;;;;;;")).hasSize(5);
    }

    @Test
    void cu006_importar_variosErroresEnVariasFilas_losInformaTodosJuntos() {
        List<String> errores = erroresAlImportar(
                ENCABEZADO + "\n1;;;;XX;;Z;;;;ni\n2;A;B;1;DNI;;;;;;\n3;C;D;2;YY;;;;;;");

        assertThat(errores).hasSize(7); // 6 en la línea 2 y 1 en la línea 4
        assertThat(errores).noneMatch(e -> e.contains("Línea 3"));
        assertThat(errores).anyMatch(e -> e.contains("Línea 4"));
    }

    // ---------------------------------------------------------------
    // Límites de largo: justo en el máximo se acepta, uno más se rechaza
    // ---------------------------------------------------------------

    @Test
    void cu006_importar_apellidoDe100Caracteres_seAceptaYDe101SeRechaza() {
        assertThat(importar(ENCABEZADO + "\n" + fila(1, "A".repeat(100), "1"))).hasSize(1);
        assertThat(erroresAlImportar(ENCABEZADO + "\n" + fila(1, "A".repeat(101), "1")))
                .anyMatch(e -> e.contains("Apellido") && e.contains("100"));
    }

    @Test
    void cu006_importar_nroDocumentoDe30Caracteres_seAceptaYDe31SeRechaza() {
        assertThat(importar(ENCABEZADO + "\n" + fila(1, "A", "1".repeat(30)))).hasSize(1);
        assertThat(erroresAlImportar(ENCABEZADO + "\n" + fila(1, "A", "1".repeat(31))))
                .anyMatch(e -> e.contains("Nro documento") && e.contains("30"));
    }

    @Test
    void cu006_importar_emailDe150Caracteres_seAceptaYDe151SeRechaza() {
        String email150 = "a".repeat(144) + "@m.com";
        String email151 = "a".repeat(145) + "@m.com";

        assertThat(importar(ENCABEZADO + "\n1;A;B;1;DNI;;;;" + email150 + ";;")).hasSize(1);
        assertThat(erroresAlImportar(ENCABEZADO + "\n1;A;B;1;DNI;;;;" + email151 + ";;"))
                .anyMatch(e -> e.contains("Email") && e.contains("150"));
    }

    @Test
    void cu006_importar_nacionalidadDe81YEscolaridadDe101Caracteres_losRechaza() {
        assertThat(erroresAlImportar(ENCABEZADO + "\n1;A;B;1;DNI;;;" + "N".repeat(81) + ";;;"))
                .anyMatch(e -> e.contains("Nacionalidad") && e.contains("80"));
        assertThat(erroresAlImportar(ENCABEZADO + "\n1;A;B;1;DNI;;;;;" + "E".repeat(101) + ";"))
                .anyMatch(e -> e.contains("Escolaridad") && e.contains("100"));
    }

    // ---------------------------------------------------------------
    // Repetidos dentro del archivo
    // ---------------------------------------------------------------

    @Test
    void cu006_importar_mismoNroCandidatoEnDosFilas_informaLaLineaPrevia() {
        List<String> errores = erroresAlImportar(
                ENCABEZADO + "\n" + fila(1, "A", "10") + "\n" + fila(1, "B", "20"));

        assertThat(errores).anyMatch(e -> e.contains("Línea 3") && e.contains("ya apareció en la línea 2"));
    }

    @Test
    void cu006_importar_mismoDocumentoEnDosCandidatosVigentes_loRechaza() {
        List<String> errores = erroresAlImportar(
                ENCABEZADO + "\n" + fila(1, "A", "10") + "\n" + fila(2, "B", "10"));

        assertThat(errores).anyMatch(e -> e.contains("Línea 3")
                && e.contains("DNI 10") && e.contains("candidato 1"));
    }

    @Test
    void cu006_importar_mismoDocumentoPeroUnoEliminadoOConOtroTipo_loAcepta() {
        assertThat(importar(ENCABEZADO + "\n" + fila(1, "A", "10") + "\n2;B;C;10;DNI;;;;;;True")).hasSize(2);
        assertThat(importar(ENCABEZADO + "\n" + fila(1, "A", "10") + "\n2;B;C;10;LE;;;;;;")).hasSize(2);
    }

    // ---------------------------------------------------------------
    // Otros
    // ---------------------------------------------------------------

    @Test
    void cu006_importar_masDe100Errores_informaLosPrimeros100YCuentaElResto() {
        StringBuilder csv = new StringBuilder(ENCABEZADO);
        for (int i = 1; i <= 150; i++) {
            csv.append("\n").append(i).append(";A;B;1;XX;;;;;;");
        }

        List<String> errores = erroresAlImportar(csv.toString());

        assertThat(errores).hasSize(101);
        assertThat(errores.get(100)).isEqualTo("... y 50 error(es) más.");
    }

    @Test
    void cu006_importar_archivoNulo_lanzaNullPointerException() {
        assertThatThrownBy(() -> adaptador.importar(null)).isInstanceOf(NullPointerException.class);
    }

    @Test
    void cu006_importar_laListaDeErroresNoSePuedeModificar() {
        List<String> errores = erroresAlImportar(ENCABEZADO + "\n2;A;B;1;XX;;;;;;");

        assertThatThrownBy(() -> errores.add("otro")).isInstanceOf(UnsupportedOperationException.class);
    }

    // ---------------------------------------------------------------
    // Auxiliares
    // ---------------------------------------------------------------

    private List<Candidato> importar(String csv) {
        return adaptador.importar(new ByteArrayInputStream(csv.getBytes(StandardCharsets.UTF_8)));
    }

    /** Importa un archivo que se espera inválido y devuelve los errores informados. */
    private List<String> erroresAlImportar(String csv) {
        try {
            importar(csv);
        } catch (ImportacionInvalidaException e) {
            return e.getErrores();
        }
        throw new AssertionError("Se esperaba una ImportacionInvalidaException y el archivo se importó");
    }

    /** Fila válida con el número, apellido y documento indicados. */
    private String fila(int nroCandidato, String apellido, String nroDocumento) {
        return nroCandidato + ";" + apellido + ";ANA;" + nroDocumento
                + ";DNI;1990-05-20;M;ARGENTINA;a@mail.com;UNIV;False";
    }
}
