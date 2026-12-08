package com.g14.capitalhumano.dao;

import java.util.Optional;

import com.g14.capitalhumano.entity.Usuario;

public interface IUsuarioDAO {

	    Optional<Usuario> buscarPorUser(String user);

	        Optional<Usuario> findById(Integer id);
}
