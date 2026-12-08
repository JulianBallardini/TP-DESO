import { apiFetch } from "@/lib/apiClient";
import {
  borrarToken,
  guardarCandidato,
  guardarSesionUsuario,
  guardarToken,
} from "@/lib/session";
import {
  AuthResponseDTO,
  LoginCandidatoRequest,
  LoginConsultorRequest,
} from "@/types/auth";

export async function loginConsultor(req: LoginConsultorRequest): Promise<AuthResponseDTO> {
  const resp = await apiFetch<AuthResponseDTO>("/auth/consultor", {
    method: "POST",
    body: JSON.stringify(req),
  });

  guardarToken(resp.token);
  guardarSesionUsuario({
    rol: "CONSULTOR",
    usuario: resp.consultor?.nombre ?? req.usuario.trim().toUpperCase(),
  });
  return resp;
}

export async function loginCandidato(req: LoginCandidatoRequest): Promise<AuthResponseDTO> {
  const resp = await apiFetch<AuthResponseDTO>("/auth/candidato", {
    method: "POST",
    body: JSON.stringify(req),
  });

  guardarToken(resp.token);
  if (resp.candidato) {
    guardarCandidato(resp.candidato);
    guardarSesionUsuario({
      rol: "CANDIDATO",
      nombre: resp.candidato.nombre,
      apellido: resp.candidato.apellido,
      nroCandidato: resp.candidato.nroCandidato,
    });
  } else {
    guardarSesionUsuario({
      rol: "CANDIDATO",
      nombre: `${req.tipoDocumento} ${req.nroDocumento}`,
      apellido: "",
    });
  }
  return resp;
}

export async function cerrarSesion(): Promise<void> {
  try {
    await apiFetch<void>("/auth/logout", { method: "POST" });
  } finally {
    borrarToken(); // aunque falle el back, se cierra la sesión en el front
  }
}
