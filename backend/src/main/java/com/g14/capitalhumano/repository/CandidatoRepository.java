package com.g14.capitalhumano.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import com.g14.capitalhumano.dao.ICandidatoDAO;
import com.g14.capitalhumano.entity.Candidato;
import com.g14.capitalhumano.entity.TipoDocumento;

import jakarta.persistence.EntityManager;

import lombok.RequiredArgsConstructor;

@Repository
@Transactional
@RequiredArgsConstructor
public class CandidatoRepository implements ICandidatoDAO {

	private final EntityManager entityManager;

	@Override
	public List<Candidato> buscar(
			    String apellido,
			        String nombre,
				    Integer nroCandidato) {

		    StringBuilder jpql = new StringBuilder(
				            """
					            SELECT c
						            FROM Candidato c
							            WHERE c.eliminado = false
								            """
									        );

		        if (apellido != null && !apellido.isBlank()) {
				        jpql.append(
							            " AND UPPER(c.apellido) LIKE UPPER(:apellido)"
								            );
					    }

			    if (nombre != null && !nombre.isBlank()) {
				            jpql.append(
							                " AND UPPER(c.nombre) LIKE UPPER(:nombre)"
									        );
					        }

			        if (nroCandidato != null) {
					        jpql.append(
								            " AND c.nroCandidato = :nroCandidato"
									            );
						    }

				    jpql.append(
						            " ORDER BY c.apellido, c.nombre"
							        );

				        var query = entityManager.createQuery(
							        jpql.toString(),
								        Candidato.class
									    );

					    if (apellido != null && !apellido.isBlank()) {
						            query.setParameter(
									                "apellido",
											            "%" + apellido.trim() + "%"
												            );
							        }

					        if (nombre != null && !nombre.isBlank()) {
							        query.setParameter(
										            "nombre",
											                "%" + nombre.trim() + "%"
													        );
								    }

						    if (nroCandidato != null) {
							            query.setParameter(
										                "nroCandidato",
												            nroCandidato
													            );
								        }

						        return query.getResultList();
			    }

	@Override
	public Optional<Candidato> buscarPorDocumento(TipoDocumento tipo, String nroDocumento) {

	List<Candidato> resultados =
		entityManager.createQuery(
			"SELECT c " +
			"FROM Candidato c " +
			"WHERE c.tipoDocumento = :tipo " +
			"AND c.nroDocumento = :nro " +
			"AND c.eliminado = false",
			Candidato.class)
		.setParameter("tipo", tipo)
		.setParameter("nro", nroDocumento)
		.getResultList();

	         return resultados.isEmpty()
			? Optional.empty()
			: Optional.of(resultados.getFirst());
	}

	@Override
	public Optional<Candidato> findById(Integer nroCandidato) {

		Candidato candidato =
			entityManager.find(
				Candidato.class,
				nroCandidato);

		return Optional.ofNullable(candidato);
	}

	/**
	 * Persiste un candidato nuevo (CU006 - Importar candidatos).
	 * <p>
	 * El numero de candidato no se autogenera: lo asigna quien invoca,
	 * porque es la clave unica que viene en el archivo CSV. Si ya existe un
	 * candidato con ese numero, la base rechaza el alta al confirmar la
	 * transaccion; por eso quien llama debe consultar antes con
	 * {@link #findById(Integer)}.
	 *
	 * @param candidato candidato nuevo, con su numero ya asignado
	 */
	@Override
	public void guardar(Candidato candidato) {
		entityManager.persist(candidato);
	}

	/**
	 * Actualiza los datos de un candidato existente (CU006 - Importar
	 * candidatos). Tambien sirve para reactivar a un candidato dado de baja,
	 * enviandolo con {@code eliminado = false}.
	 * <p>
	 * Usa {@code merge}: si el numero de candidato no existe, lo inserta en
	 * lugar de fallar. Por eso quien llama debe verificar antes que exista.
	 *
	 * @param candidato candidato con los datos nuevos
	 */
	@Override
	public void actualizar(Candidato candidato) {
		entityManager.merge(candidato);
	}

	/**
	 * Da de baja logica a un candidato: lo marca como eliminado sin borrar
	 * la fila, para conservar sus cuestionarios y resultados. Si el numero no
	 * existe, no hace nada (mismo criterio que
	 * {@code PreguntaRepository.eliminarLogico}).
	 * <p>
	 * Busca con {@link #findById(Integer)}, que no filtra por eliminado, asi
	 * que tambien funciona (sin efecto) sobre un candidato ya dado de baja.
	 *
	 * @param nroCandidato numero del candidato a dar de baja
	 */
	@Override
	public void eliminarLogico(Integer nroCandidato) {
		findById(nroCandidato)
			.ifPresent(candidato -> candidato.setEliminado(true));
	}

}
