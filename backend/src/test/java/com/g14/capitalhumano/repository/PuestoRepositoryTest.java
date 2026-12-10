package com.g14.capitalhumano.repository;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import com.g14.capitalhumano.entity.CaracteristicaPuesto;
import com.g14.capitalhumano.entity.Competencia;
import com.g14.capitalhumano.entity.Puesto;

import jakarta.persistence.EntityManager;

@SpringBootTest
@Transactional
class PuestoRepositoryTest {

	@Autowired
	private PuestoRepository repository;

	@Autowired
	private CompetenciaRepository competenciaRepository;

	@Autowired
	private EntityManager entityManager;

	@Test
	void debeGuardarPuestoConCaracteristicasYDetectarDuplicadosInclusoInactivos() {
		Competencia comp = competenciaRepository.findByCodigo("COMP001").orElseThrow();

		Puesto puesto = new Puesto();
		puesto.setCodigo("P_TEST_9");
		puesto.setNombre("ARQUITECTO DE SOFTWARE");
		puesto.setDescripcion("DISENO DE SISTEMAS");
		puesto.setEmpresa("ACME");
		puesto.setActivo(true);
		puesto.setCaracteristicas(List.of(new CaracteristicaPuesto(null, 8.5, puesto, comp)));

		repository.guardar(puesto);
		entityManager.flush();
		entityManager.clear();

		assertThat(repository.existePorCodigo(" p_test_9 ")).isTrue();
		assertThat(repository.existePorNombre(" arquitecto de software ")).isTrue();
		assertThat(repository.existePorCodigo("INEXISTENTE")).isFalse();
		assertThat(repository.existePorNombre("INEXISTENTE")).isFalse();

		repository.eliminarLogico(puesto.getPuestoId());
		entityManager.flush();
		entityManager.clear();

		assertThat(repository.existePorCodigo("P_TEST_9")).isTrue();
		assertThat(repository.existePorNombre("ARQUITECTO DE SOFTWARE")).isTrue();
	}
}
