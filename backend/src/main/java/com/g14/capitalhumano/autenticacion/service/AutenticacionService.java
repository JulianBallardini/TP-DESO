package com.g14.capitalhumano.autenticacion.service;
import com.g14.capitalhumano.dto.CandidatoCuestionarioDTO;
import com.g14.capitalhumano.dto.UsuarioDTO;
import com.g14.capitalhumano.entity.TipoDocumento;

// Interfaz del servicio de autenticación (GestorAutenticacion en el diagrama de clases).
// Corresponde al CU001 - Autenticar usuario.


public interface AutenticacionService {
    UsuarioDTO autenticarConsultor(String user, String pass);
    CandidatoCuestionarioDTO autenticarCandidato(TipoDocumento tipo, String nro, String clave);
    void cerrarSesion();
}