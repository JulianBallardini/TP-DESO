package com.g14.capitalhumano.service.importacion;

import java.io.IOException;
import java.io.InputStream;
import java.nio.ByteBuffer;
import java.nio.charset.CharacterCodingException;
import java.nio.charset.Charset;
import java.nio.charset.CodingErrorAction;
import java.nio.charset.StandardCharsets;
import java.text.Normalizer;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.stream.Collectors;

import org.springframework.stereotype.Component;

import com.g14.capitalhumano.entity.Candidato;
import com.g14.capitalhumano.entity.Genero;
import com.g14.capitalhumano.entity.TipoDocumento;
import com.g14.capitalhumano.exception.ImportacionInvalidaException;

/**
 * Adaptador (patrón Adapter) que traduce el CSV exportado por el sistema de
 * gestión de candidatos y CV al modelo de dominio {@link Candidato} (CU006).
 * <p>
 * Formato esperado, según el CU006:
 * <ul>
 *   <li>Separador de columnas: punto y coma ({@code ;}).</li>
 *   <li>La primera fila contiene los nombres de las columnas.</li>
 *   <li>Columnas: Nro candidato, Apellido, Nombre, Nro documento, Tipo
 *       documento (DNI, LE, LC, PP), Fecha de nacimiento (aaaa-mm-dd), Género
 *       (H/M), Nacionalidad, Email, Escolaridad, Eliminado (True/False).</li>
 * </ul>
 * Las columnas se ubican por su nombre y no por su posición, ignorando
 * mayúsculas, tildes y espacios de más, así que el orden en el archivo no
 * importa. El archivo se lee como UTF-8 (con o sin BOM); si no es UTF-8
 * válido, se interpreta como Windows-1252, que es lo que genera Excel al
 * guardar como "CSV".
 * <p>
 * Es todo o nada: se revisan todas las filas y, si alguna tiene problemas,
 * se informan <strong>todos</strong> juntos en una {@link
 * ImportacionInvalidaException} y no se devuelve ningún candidato.
 */
@Component
public class CandidatoCSVAdapter implements ICandidatoImportador {

    private static final String SEPARADOR = ";";
    private static final String MARCA_BOM = "\uFEFF";
    private static final Charset WINDOWS_1252 = Charset.forName("windows-1252");

    /** Tope de errores que se informan, para no devolver miles de líneas. */
    private static final int MAX_ERRORES_REPORTADOS = 100;

    // Largos máximos: los mismos que las columnas de la tabla candidato.
    private static final int MAX_APELLIDO = 100;
    private static final int MAX_NOMBRE = 100;
    private static final int MAX_NRO_DOCUMENTO = 30;
    private static final int MAX_NACIONALIDAD = 80;
    private static final int MAX_EMAIL = 150;
    private static final int MAX_ESCOLARIDAD = 100;

    /** Columnas del CSV, con el título tal como lo define el CU006. */
    private enum Columna {
        NRO_CANDIDATO("Nro candidato"),
        APELLIDO("Apellido"),
        NOMBRE("Nombre"),
        NRO_DOCUMENTO("Nro documento"),
        TIPO_DOCUMENTO("Tipo documento"),
        FECHA_NACIMIENTO("Fecha de nacimiento"),
        GENERO("Género"),
        NACIONALIDAD("Nacionalidad"),
        EMAIL("Email"),
        ESCOLARIDAD("Escolaridad"),
        ELIMINADO("Eliminado");

        private final String titulo;

        Columna(String titulo) {
            this.titulo = titulo;
        }

        /** Título normalizado, que es con lo que se compara contra el encabezado del archivo. */
        String clave() {
            return normalizar(titulo);
        }
    }

    /** Una fila de datos del CSV: su número de línea y el valor de cada columna. */
    private record Fila(int linea, Map<Columna, String> valores) {
        String valor(Columna columna) {
            return valores.getOrDefault(columna, "");
        }
    }

    /** Un candidato ya convertido, junto con la línea del archivo de la que salió. */
    private record CandidatoLeido(int linea, Candidato candidato) {
    }

    @Override
    public List<Candidato> importar(InputStream archivo) {
        Objects.requireNonNull(archivo, "El archivo a importar no puede ser nulo");
        List<String> errores = new ArrayList<>();

        List<Fila> filas = parsearCSV(archivo, errores);

        List<CandidatoLeido> leidos = new ArrayList<>();
        for (Fila fila : filas) {
            mapearCandidato(fila, errores)
                    .ifPresent(candidato -> leidos.add(new CandidatoLeido(fila.linea(), candidato)));
        }
        detectarDuplicados(leidos, errores);

        if (!errores.isEmpty()) {
            throw new ImportacionInvalidaException(limitar(errores));
        }
        return leidos.stream().map(CandidatoLeido::candidato).toList();
    }

    // ------------------------------------------------------------------
    // Lectura del archivo
    // ------------------------------------------------------------------

    /**
     * Lee el archivo, valida el encabezado y devuelve las filas de datos
     * (ignorando las líneas en blanco). Las filas con más celdas que el
     * encabezado se descartan y se anotan en {@code errores}.
     */
    private List<Fila> parsearCSV(InputStream archivo, List<String> errores) {
        List<String> lineas = leerLineas(archivo);

        int posicionEncabezado = -1;
        for (int i = 0; i < lineas.size(); i++) {
            if (!lineas.get(i).isBlank()) {
                posicionEncabezado = i;
                break;
            }
        }
        if (posicionEncabezado < 0) {
            throw new ImportacionInvalidaException(
                    List.of("El archivo está vacío: falta la fila de encabezados."));
        }

        String[] encabezados = dividir(lineas.get(posicionEncabezado));
        if (encabezados.length == 1 && encabezados[0].contains(",")) {
            // Error muy común (Excel exporta con coma según la configuración regional):
            // se avisa de la causa en lugar de listar las 11 columnas como faltantes.
            throw new ImportacionInvalidaException(List.of(
                    "El archivo parece estar separado por comas; las columnas deben separarse con punto y coma (;)."));
        }
        Map<Columna, Integer> posiciones = ubicarColumnas(encabezados);

        List<Fila> filas = new ArrayList<>();
        for (int i = posicionEncabezado + 1; i < lineas.size(); i++) {
            String linea = lineas.get(i);
            if (linea.isBlank()) {
                continue;
            }
            int numeroLinea = i + 1;
            String[] celdas = dividir(linea);
            if (celdas.length > encabezados.length) {
                errores.add("Línea " + numeroLinea + ": tiene " + celdas.length
                        + " columnas pero el encabezado define " + encabezados.length
                        + " (¿hay un ';' dentro de algún valor?).");
                continue;
            }
            Map<Columna, String> valores = new EnumMap<>(Columna.class);
            for (Map.Entry<Columna, Integer> entrada : posiciones.entrySet()) {
                int posicion = entrada.getValue();
                valores.put(entrada.getKey(), posicion < celdas.length ? celdas[posicion].trim() : "");
            }
            filas.add(new Fila(numeroLinea, valores));
        }
        return filas;
    }

    private List<String> leerLineas(InputStream archivo) {
        byte[] bytes;
        try {
            bytes = archivo.readAllBytes();
        } catch (IOException e) {
            throw new ImportacionInvalidaException(
                    List.of("No se pudo leer el archivo: " + e.getMessage()));
        }
        String texto = decodificar(bytes);
        if (texto.startsWith(MARCA_BOM)) {
            texto = texto.substring(1);
        }
        return texto.lines().toList();
    }

    /** UTF-8 si es válido; si no, Windows-1252 (el "CSV" de Excel en Windows). */
    private String decodificar(byte[] bytes) {
        try {
            return StandardCharsets.UTF_8.newDecoder()
                    .onMalformedInput(CodingErrorAction.REPORT)
                    .onUnmappableCharacter(CodingErrorAction.REPORT)
                    .decode(ByteBuffer.wrap(bytes))
                    .toString();
        } catch (CharacterCodingException e) {
            return new String(bytes, WINDOWS_1252);
        }
    }

    private String[] dividir(String linea) {
        // El límite -1 conserva las celdas vacías del final ("a;b;;" son 4 celdas).
        return linea.split(SEPARADOR, -1);
    }

    private Map<Columna, Integer> ubicarColumnas(String[] encabezados) {
        Map<Columna, Integer> posiciones = new EnumMap<>(Columna.class);
        for (int i = 0; i < encabezados.length; i++) {
            String clave = normalizar(encabezados[i]);
            for (Columna columna : Columna.values()) {
                if (columna.clave().equals(clave)) {
                    posiciones.putIfAbsent(columna, i);
                }
            }
        }
        List<String> faltantes = Arrays.stream(Columna.values())
                .filter(columna -> !posiciones.containsKey(columna))
                .map(columna -> "Falta la columna '" + columna.titulo + "' en el encabezado.")
                .toList();
        if (!faltantes.isEmpty()) {
            throw new ImportacionInvalidaException(faltantes);
        }
        return posiciones;
    }

    // ------------------------------------------------------------------
    // Conversión fila -> Candidato
    // ------------------------------------------------------------------

    /**
     * Convierte una fila en un {@link Candidato}. Si la fila tiene problemas
     * los agrega a {@code errores} (todos los de la fila, no solo el primero)
     * y devuelve vacío.
     */
    private Optional<Candidato> mapearCandidato(Fila fila, List<String> errores) {
        int erroresAntes = errores.size();

        Integer nroCandidato = leerNroCandidato(fila, errores);
        String apellido = leerTexto(fila, Columna.APELLIDO, true, MAX_APELLIDO, errores);
        String nombre = leerTexto(fila, Columna.NOMBRE, true, MAX_NOMBRE, errores);
        String nroDocumento = leerTexto(fila, Columna.NRO_DOCUMENTO, true, MAX_NRO_DOCUMENTO, errores);
        TipoDocumento tipoDocumento = leerTipoDocumento(fila, errores);
        LocalDate fechaNacimiento = leerFechaNacimiento(fila, errores);
        Genero genero = leerGenero(fila, errores);
        String nacionalidad = leerTexto(fila, Columna.NACIONALIDAD, false, MAX_NACIONALIDAD, errores);
        String email = leerTexto(fila, Columna.EMAIL, false, MAX_EMAIL, errores);
        String escolaridad = leerTexto(fila, Columna.ESCOLARIDAD, false, MAX_ESCOLARIDAD, errores);
        Boolean eliminado = leerEliminado(fila, errores);

        if (errores.size() > erroresAntes) {
            return Optional.empty();
        }
        return Optional.of(Candidato.builder()
                .nroCandidato(nroCandidato)
                // Apellido y nombre en mayúsculas, como el resto de los datos literales del sistema.
                .apellido(apellido.toUpperCase(Locale.ROOT))
                .nombre(nombre.toUpperCase(Locale.ROOT))
                .nroDocumento(nroDocumento)
                .tipoDocumento(tipoDocumento)
                .fechaNacimiento(fechaNacimiento)
                .genero(genero)
                .nacionalidad(nacionalidad)
                .email(email)
                .escolaridad(escolaridad)
                .eliminado(eliminado)
                .build());
    }

    private Integer leerNroCandidato(Fila fila, List<String> errores) {
        String valor = fila.valor(Columna.NRO_CANDIDATO);
        if (valor.isEmpty()) {
            errores.add(error(fila, Columna.NRO_CANDIDATO, "es obligatorio."));
            return null;
        }
        try {
            int numero = Integer.parseInt(valor);
            if (numero <= 0) {
                errores.add(error(fila, Columna.NRO_CANDIDATO,
                        "debe ser un entero positivo (valor: '" + valor + "')."));
                return null;
            }
            return numero;
        } catch (NumberFormatException e) {
            errores.add(error(fila, Columna.NRO_CANDIDATO, "'" + valor + "' no es un número entero válido."));
            return null;
        }
    }

    /** Texto con largo máximo. Devuelve null si falta (y es obligatorio) o si se pasa del largo. */
    private String leerTexto(Fila fila, Columna columna, boolean obligatorio, int maximo, List<String> errores) {
        String valor = fila.valor(columna);
        if (valor.isEmpty()) {
            if (obligatorio) {
                errores.add(error(fila, columna, "es obligatorio."));
            }
            return null;
        }
        if (valor.length() > maximo) {
            errores.add(error(fila, columna,
                    "supera el máximo de " + maximo + " caracteres (tiene " + valor.length() + ")."));
            return null;
        }
        return valor;
    }

    private TipoDocumento leerTipoDocumento(Fila fila, List<String> errores) {
        String valor = fila.valor(Columna.TIPO_DOCUMENTO);
        if (valor.isEmpty()) {
            errores.add(error(fila, Columna.TIPO_DOCUMENTO, "es obligatorio."));
            return null;
        }
        try {
            return TipoDocumento.valueOf(valor.toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            String permitidos = Arrays.stream(TipoDocumento.values())
                    .map(Enum::name)
                    .collect(Collectors.joining(", "));
            errores.add(error(fila, Columna.TIPO_DOCUMENTO,
                    "'" + valor + "' no es válido; valores permitidos: " + permitidos + "."));
            return null;
        }
    }

    private LocalDate leerFechaNacimiento(Fila fila, List<String> errores) {
        String valor = fila.valor(Columna.FECHA_NACIMIENTO);
        if (valor.isEmpty()) {
            return null;
        }
        try {
            return LocalDate.parse(valor);
        } catch (DateTimeParseException e) {
            errores.add(error(fila, Columna.FECHA_NACIMIENTO,
                    "'" + valor + "' no es una fecha válida; el formato es aaaa-mm-dd."));
            return null;
        }
    }

    /** El CU006 define H/M. Aunque el enum {@link Genero} tiene X, el archivo no la admite. */
    private Genero leerGenero(Fila fila, List<String> errores) {
        String valor = fila.valor(Columna.GENERO);
        if (valor.isEmpty()) {
            return null;
        }
        return switch (valor.toUpperCase(Locale.ROOT)) {
            case "H" -> Genero.H;
            case "M" -> Genero.M;
            default -> {
                errores.add(error(fila, Columna.GENERO,
                        "'" + valor + "' no es válido; valores permitidos: H, M."));
                yield null;
            }
        };
    }

    /** True/False sin distinguir mayúsculas. Vacío se considera False. */
    private Boolean leerEliminado(Fila fila, List<String> errores) {
        String valor = fila.valor(Columna.ELIMINADO);
        if (valor.isEmpty() || valor.equalsIgnoreCase("false")) {
            return Boolean.FALSE;
        }
        if (valor.equalsIgnoreCase("true")) {
            return Boolean.TRUE;
        }
        errores.add(error(fila, Columna.ELIMINADO, "'" + valor + "' no es válido; debe ser True o False."));
        return null;
    }

    private String error(Fila fila, Columna columna, String detalle) {
        return "Línea " + fila.linea() + ", columna " + columna.titulo + ": " + detalle;
    }

    // ------------------------------------------------------------------
    // Controles entre filas
    // ------------------------------------------------------------------

    /**
     * Detecta repetidos dentro del archivo: el mismo número de candidato en
     * dos filas (es la clave única de la importación) o el mismo documento en
     * dos candidatos vigentes, que haría ambiguo el ingreso al cuestionario.
     * Un documento repetido no molesta si el candidato está marcado como eliminado.
     */
    private void detectarDuplicados(List<CandidatoLeido> leidos, List<String> errores) {
        Map<Integer, Integer> lineaPorNumero = new HashMap<>();
        Map<String, CandidatoLeido> vigentePorDocumento = new HashMap<>();

        for (CandidatoLeido leido : leidos) {
            Candidato candidato = leido.candidato();

            Integer lineaPrevia = lineaPorNumero.putIfAbsent(candidato.getNroCandidato(), leido.linea());
            if (lineaPrevia != null) {
                errores.add("Línea " + leido.linea() + ", columna " + Columna.NRO_CANDIDATO.titulo
                        + ": el número " + candidato.getNroCandidato()
                        + " ya apareció en la línea " + lineaPrevia + ".");
            }

            if (!Boolean.TRUE.equals(candidato.getEliminado())) {
                String documento = candidato.getTipoDocumento() + " " + candidato.getNroDocumento();
                CandidatoLeido previo = vigentePorDocumento.putIfAbsent(documento, leido);
                if (previo != null
                        && !previo.candidato().getNroCandidato().equals(candidato.getNroCandidato())) {
                    errores.add("Línea " + leido.linea() + ", columna " + Columna.NRO_DOCUMENTO.titulo
                            + ": el documento " + documento + " ya está asignado al candidato "
                            + previo.candidato().getNroCandidato() + " (línea " + previo.linea() + ").");
                }
            }
        }
    }

    private List<String> limitar(List<String> errores) {
        if (errores.size() <= MAX_ERRORES_REPORTADOS) {
            return errores;
        }
        List<String> recortados = new ArrayList<>(errores.subList(0, MAX_ERRORES_REPORTADOS));
        recortados.add("... y " + (errores.size() - MAX_ERRORES_REPORTADOS) + " error(es) más.");
        return recortados;
    }

    /** Minúsculas, sin tildes y con espacios simples: "  GÉNERO " -> "genero". */
    private static String normalizar(String texto) {
        String sinTildes = Normalizer.normalize(texto, Normalizer.Form.NFD).replaceAll("\\p{M}", "");
        return sinTildes.trim().toLowerCase(Locale.ROOT).replaceAll("\\s+", " ");
    }
}
