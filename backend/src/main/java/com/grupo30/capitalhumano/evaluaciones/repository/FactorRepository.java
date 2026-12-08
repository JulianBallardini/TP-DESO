package com.grupo30.capitalhumano.evaluaciones.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import com.grupo30.capitalhumano.evaluaciones.dao.IFactorDAO;
import com.grupo30.capitalhumano.evaluaciones.entity.Factor;

import jakarta.persistence.EntityManager;
import lombok.RequiredArgsConstructor;

@Repository
@Transactional
@RequiredArgsConstructor
public class FactorRepository implements IFactorDAO {

	    private final EntityManager entityManager;

	@Override
	public List<Factor> buscar(
		String comp,
		String nombre) {

		StringBuilder jpql = new StringBuilder(
			"SELECT f " +
			"FROM Factor f " +
			"WHERE f.activo = true "
		);

		if (comp != null && !comp.isBlank()) {
			jpql.append(
				"AND UPPER(f.competencia.nombre) " +
				"LIKE UPPER(:comp) "
			);
		}

		if (nombre != null && !nombre.isBlank()) {
			jpql.append(
				"AND UPPER(f.nombre) " +
				"LIKE UPPER(:nombre) "
			);
		}
		
		jpql.append("ORDER BY f.nombre");
			
		var query =
			entityManager.createQuery(
				jpql.toString(),
				Factor.class
			);

		if (comp != null && !comp.isBlank()) {
			query.setParameter(
				"comp",
				"%" + comp + "%"
			);
		}

		if (nombre != null && !nombre.isBlank()) {
			query.setParameter(
				"nombre",
				"%" + nombre + "%"
			);
		}
		
		return query.getResultList();
	}

	@Override
	public Optional<Factor> findByCodigo(String codigo) {

		List<Factor> resultados =
			entityManager.createQuery(
				"SELECT f " +
				"FROM Factor f " +
				"WHERE f.codigo = :codigo " +
				"AND f.activo = true",
				Factor.class)
			.setParameter("codigo", codigo)
			.getResultList();

		return resultados.isEmpty()
			? Optional.empty()
			: Optional.of(resultados.getFirst());
	}

	@Override
	public void guardar(Factor factor) {

		entityManager.persist(factor);
	}


	@Override
	public void actualizar(Factor factor) {

		entityManager.merge(factor);
	}

	@Override
	public void eliminarLogico(String codigo) {
	
		findByCodigo(codigo)
		.ifPresent(
			factor -> factor.setActivo(false)
		);
	}

	@Override
	public List<Factor> buscarPorCompetencia(
		String codigoCompetencia) {

		return entityManager.createQuery(
			"""
			SELECT f
			FROM Factor f
			WHERE f.activo = true
			AND f.competencia.codigo = :codigoCompetencia
			ORDER BY f.nroOrden
			""",
			Factor.class)
			.setParameter(
				"codigoCompetencia",
				codigoCompetencia
				)
			.getResultList();
	}

	@Override 
	public boolean existeFactorConCodigo(String codigo) {
		return !entityManager.createQuery( //Compara sin importar espacios ni mayusculas
			"""
			SELECT f.codigo
			FROM Factor f
			WHERE UPPER(TRIM(f.codigo)) = UPPER(TRIM(:codigo)) 
			""",
			String.class)
			.setParameter("codigo", codigo)
			.setMaxResults(1)
			.getResultList()
			.isEmpty();
	}

	@Override 
	public boolean existeFactorConNombre(String nombre) {
		return !entityManager.createQuery( //Compara sin importar espacios ni mayusculas
			"""
			SELECT f.nombre
			FROM Factor f
			WHERE UPPER(TRIM(f.nombre)) = UPPER(TRIM(:nombre))
			""",
			String.class)
			.setParameter("nombre", nombre)
			.setMaxResults(1)
			.getResultList()
			.isEmpty();
	}

	@Override 
	public boolean existeNroOrdenEnCompetencia(String codigoCompetencia, int nroOrden) {
		return !entityManager.createQuery( //Compara sin importar espacios ni mayusculas
			"""
			SELECT f.nroOrden
			FROM Factor f
			WHERE UPPER(TRIM(f.competencia.codigo)) = UPPER(TRIM(:codigoCompetencia))
			AND f.nroOrden = :nroOrden
			AND f.activo = true
			""",
			Integer.class)
			.setParameter("codigoCompetencia", codigoCompetencia)
			.setParameter("nroOrden", nroOrden)
			.setMaxResults(1)
			.getResultList()
			.isEmpty();
	}
}
