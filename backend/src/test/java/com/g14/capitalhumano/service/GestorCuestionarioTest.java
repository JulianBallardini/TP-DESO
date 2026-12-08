package com.g14.capitalhumano.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.tuple;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.g14.capitalhumano.dao.IBloquePreguntasDAO;
import com.g14.capitalhumano.dao.ICuestionarioDAO;
import com.g14.capitalhumano.dao.IPreguntaCuestionarioDAO;
import com.g14.capitalhumano.dao.IResultadoCompetenciaDAO;
import com.g14.capitalhumano.dao.IResultadoFactorDAO;
import com.g14.capitalhumano.entity.BloquePreguntas;
import com.g14.capitalhumano.entity.CaracteristicaPuesto;
import com.g14.capitalhumano.entity.Competencia;
import com.g14.capitalhumano.entity.Cuestionario;
import com.g14.capitalhumano.entity.Evaluacion;
import com.g14.capitalhumano.entity.Factor;
import com.g14.capitalhumano.entity.OpcionPregunta;
import com.g14.capitalhumano.entity.Pregunta;
import com.g14.capitalhumano.entity.PreguntaCuestionario;
import com.g14.capitalhumano.entity.Puesto;
import com.g14.capitalhumano.entity.ResultadoCompetencia;
import com.g14.capitalhumano.entity.ResultadoFactor;

@ExtendWith(MockitoExtension.class)
class GestorCuestionarioTest {

    @Mock private ICuestionarioDAO cuestionarios;
    @Mock private IBloquePreguntasDAO bloques;
    @Mock private IPreguntaCuestionarioDAO preguntas;
    @Mock private IResultadoFactorDAO resultadosFactor;
    @Mock private IResultadoCompetenciaDAO resultadosCompetencia;
    @InjectMocks private GestorCuestionario gestor;

    @Test
    void cu026_promediaLasDosRespuestasPorFactorYExcluyeFactoresNoEvaluadosDelPromedio() {
        Factor alcance = factor("ALC");
        Factor tiempo = factor("TIE");
        Factor costo = factor("COS");
        Competencia competencia = new Competencia("PRO", "PROYECTOS", "GESTION", true,
                List.of(alcance, tiempo, costo));
        Puesto puesto = new Puesto();
        puesto.setCaracteristicas(List.of(new CaracteristicaPuesto(1, 5.0, puesto, competencia)));
        Evaluacion evaluacion = new Evaluacion();
        evaluacion.setPuesto(puesto);
        Cuestionario cuestionario = Cuestionario.builder().idCuestionario(7).evaluacion(evaluacion).build();
        when(cuestionarios.findById(7)).thenReturn(Optional.of(cuestionario));
        when(bloques.recuperarBloquesPorCuestionario(7)).thenReturn(List.of(
                BloquePreguntas.builder().idBloque(11).build(), BloquePreguntas.builder().idBloque(12).build()));
        when(preguntas.recuperarPorBloque(11)).thenReturn(List.of(respuesta(alcance, 0), respuesta(tiempo, 7)));
        when(preguntas.recuperarPorBloque(12)).thenReturn(List.of(respuesta(alcance, 5), respuesta(tiempo, 10)));

        gestor.calcularPuntaje(7);

        var porFactor = ArgumentCaptor.forClass(ResultadoFactor.class);
        verify(resultadosFactor, times(2)).guardar(porFactor.capture());
        assertThat(porFactor.getAllValues())
                .extracting(r -> r.getFactor().getCodigo(), ResultadoFactor::getPuntajeObtenido)
                .containsExactlyInAnyOrder(tuple("ALC", 2.5), tuple("TIE", 8.5));
        var porCompetencia = ArgumentCaptor.forClass(ResultadoCompetencia.class);
        verify(resultadosCompetencia).guardar(porCompetencia.capture());
        assertThat(porCompetencia.getValue().getCompetencia()).isSameAs(competencia);
        assertThat(porCompetencia.getValue().getPuntajeObtenido()).isEqualTo(5.5);
    }

    private static Factor factor(String codigo) {
        Factor factor = new Factor();
        factor.setCodigo(codigo);
        return factor;
    }

    private static PreguntaCuestionario respuesta(Factor factor, double ponderacion) {
        Pregunta pregunta = new Pregunta();
        pregunta.setFactor(factor);
        return PreguntaCuestionario.builder().pregunta(pregunta)
                .opcionElegida(new OpcionPregunta(null, ponderacion, pregunta, null)).build();
    }
}
