package com.g14.capitalhumano.repository;

import java.util.Optional;

import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import com.g14.capitalhumano.dao.IOpcionPreguntaDAO;
import com.g14.capitalhumano.entity.OpcionPregunta;

import jakarta.persistence.EntityManager;
import lombok.RequiredArgsConstructor;

@Repository
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class OpcionPreguntaRepository
        implements IOpcionPreguntaDAO {

	private final EntityManager entityManager;

	@Override
	public Optional<OpcionPregunta> findById(
		Integer id) {

		return Optional.ofNullable(
			entityManager.find(
				OpcionPregunta.class,
				id));
	}
}
