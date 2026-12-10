package com.g14.capitalhumano.service.ia;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import com.g14.capitalhumano.dto.OpcionPreguntaDTO;
import com.g14.capitalhumano.dto.PreguntaDTO;
import com.g14.capitalhumano.entity.ItemOpcionRespuesta;
import com.g14.capitalhumano.entity.OpcionRespuesta;

/**
 * Generador determinístico local para pruebas sin conexión cuando {@code app.ia.mock=true}.
 */
@Service
@ConditionalOnProperty(name = "app.ia.mock", havingValue = "true")
public class MockClienteIA implements ClienteIA {

    @Override
    public PreguntaDTO generarPregunta(ContextoGeneracionIA contexto) {
        OpcionRespuesta escala = seleccionarEscala(contexto);
        List<ItemOpcionRespuesta> items = escala.getItems().stream()
                .sorted(Comparator.comparing(ItemOpcionRespuesta::getOrden))
                .toList();

        List<OpcionPreguntaDTO> ponderaciones = new ArrayList<>();
        int n = items.size();
        double base = Math.floor((10.0 / n) * 100.0) / 100.0;
        double acumulado = 0.0;
        for (int i = 0; i < n; i++) {
            double peso = (i == n - 1) ? Math.round((10.0 - acumulado) * 100.0) / 100.0 : base;
            acumulado += peso;
            ponderaciones.add(OpcionPreguntaDTO.builder()
                    .orden(items.get(i).getOrden())
                    .descripcion(items.get(i).getDescripcion())
                    .ponderacion(peso)
                    .build());
        }

        int correlativo = contexto.preguntasExistentes().size() + 1;
        String factorNombre = contexto.factor().getNombre().toUpperCase(Locale.ROOT);
        String competenciaNombre = contexto.competencia().getNombre().toUpperCase(Locale.ROOT);

        String descripcion = StringUtils.hasText(contexto.descripcionContexto())
                ? contexto.descripcionContexto().trim().toUpperCase(Locale.ROOT)
                : ("EVALÚA EL FACTOR " + factorNombre + " EN LA COMPETENCIA " + competenciaNombre);

        return PreguntaDTO.builder()
                .codigoCompetencia(contexto.competencia().getCodigo())
                .nombreCompetencia(competenciaNombre)
                .codigoFactor(contexto.factor().getCodigo())
                .nombreFactor(factorNombre)
                .nombre("PREGUNTA IA " + factorNombre + " " + correlativo)
                .textoPregunta("¿CON QUÉ FRECUENCIA APLICA BUENAS PRÁCTICAS DE "
                        + factorNombre + " EN SITUACIONES DE " + competenciaNombre + "?")
                .descripcion(descripcion)
                .idOpcionRespuesta(escala.getId())
                .nombreOpcionRespuesta(escala.getNombre())
                .opcionesPregunta(ponderaciones)
                .build();
    }

    private OpcionRespuesta seleccionarEscala(ContextoGeneracionIA contexto) {
        if (contexto.idOpcionRespuestaPreferida() != null) {
            return contexto.escalasDisponibles().stream()
                    .filter(e -> contexto.idOpcionRespuestaPreferida().equals(e.getId()))
                    .findFirst()
                    .orElse(contexto.escalasDisponibles().getFirst());
        }
        return contexto.escalasDisponibles().getFirst();
    }
}
