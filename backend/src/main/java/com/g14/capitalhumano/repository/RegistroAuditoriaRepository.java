package com.g14.capitalhumano.repository;

import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import com.g14.capitalhumano.dao.IRegistroAuditoriaDAO;
import com.g14.capitalhumano.entity.RegistroAuditoria;

import jakarta.persistence.EntityManager;
import lombok.RequiredArgsConstructor;

@Repository
@Transactional
@RequiredArgsConstructor
public class RegistroAuditoriaRepository implements IRegistroAuditoriaDAO {

	private final EntityManager entityManager;

	@Override
	public void guardar(RegistroAuditoria registro) {
		entityManager.persist(registro);
	}
}
