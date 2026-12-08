package com.g14.capitalhumano.dao;

import java.util.Optional;

import com.g14.capitalhumano.entity.ConfiguracionSistema;

public interface IConfiguracionSistemaDAO {

	Optional<ConfiguracionSistema> obtener(String clave);
}
