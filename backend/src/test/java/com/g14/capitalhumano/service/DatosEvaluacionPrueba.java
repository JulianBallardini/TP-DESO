package com.g14.capitalhumano.service;

import com.g14.capitalhumano.dao.IPuestoDAO;
import com.g14.capitalhumano.entity.Candidato;
import com.g14.capitalhumano.entity.Puesto;
import com.g14.capitalhumano.entity.TipoDocumento;

import jakarta.persistence.EntityManager;

final class DatosEvaluacionPrueba {

    private DatosEvaluacionPrueba() {
    }

    static Candidato crearCandidato(EntityManager entityManager, int numero) {
        Candidato candidato = Candidato.builder().nroCandidato(numero)
                .apellido("ALVAREZ").nombre("ANA")
                .tipoDocumento(TipoDocumento.DNI).nroDocumento(Integer.toString(numero))
                .build();
        entityManager.persist(candidato);
        return candidato;
    }

    static Puesto buscarPuestoEvaluable(IPuestoDAO puestos) {
        return puestos.buscar("P001", null, null).stream()
                .filter(puesto -> "P001".equals(puesto.getCodigo()))
                .findFirst().orElseThrow(() -> new AssertionError("Falta el puesto de prueba P001"));
    }
}
