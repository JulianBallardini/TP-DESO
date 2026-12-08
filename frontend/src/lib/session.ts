import { CandidatoCuestionarioDTO } from "@/types/candidatoCuestionario";

const CLAVE = "token";
const CLAVE_CANDIDATO = "candidato";
const CLAVE_SESION = "sesion_usuario";
const EVENTO_SESION = "sesion-cambiada";
export const COOKIE_ROL = "ch_rol";

export type RolUsuario = "CONSULTOR" | "CANDIDATO";

export type SesionUsuario =
  | { rol: "CONSULTOR"; usuario: string }
  | { rol: "CANDIDATO"; nombre: string; apellido: string; nroCandidato?: number };

function escribirCookieRol(rol: RolUsuario | null) {
  if (typeof document === "undefined") return;
  if (rol) {
    document.cookie = `${COOKIE_ROL}=${rol}; Path=/; SameSite=Lax`;
  } else {
    document.cookie = `${COOKIE_ROL}=; Path=/; Max-Age=0; SameSite=Lax`;
  }
}

function notificarCambioSesion() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(EVENTO_SESION));
  }
}

export function guardarToken(token: string) {
  try {
    sessionStorage.setItem(CLAVE, token);
  } catch {}
  notificarCambioSesion();
}

export function obtenerToken(): string | null {
  try {
    return sessionStorage.getItem(CLAVE);
  } catch {
    return null;
  }
}

export function borrarToken() {
  try {
    sessionStorage.removeItem(CLAVE);
    sessionStorage.removeItem(CLAVE_CANDIDATO);
    sessionStorage.removeItem(CLAVE_SESION);
  } catch {}
  escribirCookieRol(null);
  notificarCambioSesion();
}

// Claims del JWT (sin verificar la firma, eso lo hace el back).
// Sirve cuando el token se cargó a mano desde Postman y no pasó por loginCandidato.
export function obtenerClaimsToken(): Record<string, unknown> | null {
  const token = obtenerToken();
  const payload = token?.split(".")[1];
  if (!payload) return null;
  try {
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "=")));
  } catch {
    return null;
  }
}

// Datos del candidato logueado (idCuestionario, estado, nombre) para el CU026
export function guardarCandidato(candidato: CandidatoCuestionarioDTO) {
  try {
    sessionStorage.setItem(CLAVE_CANDIDATO, JSON.stringify(candidato));
  } catch {}
}

export function obtenerCandidato(): CandidatoCuestionarioDTO | null {
  try {
    const valor = sessionStorage.getItem(CLAVE_CANDIDATO);
    return valor ? (JSON.parse(valor) as CandidatoCuestionarioDTO) : null;
  } catch {
    return null;
  }
}

export function guardarSesionUsuario(sesion: SesionUsuario) {
  try {
    sessionStorage.setItem(CLAVE_SESION, JSON.stringify(sesion));
  } catch {}
  escribirCookieRol(sesion.rol);
  notificarCambioSesion();
}

export function obtenerSesionUsuario(): SesionUsuario | null {
  if (typeof window === "undefined") return null;
  const token = obtenerToken();
  if (!token) return null;

  try {
    const raw = sessionStorage.getItem(CLAVE_SESION);
    if (raw) return JSON.parse(raw) as SesionUsuario;
  } catch {}

  const candidato = obtenerCandidato();
  if (candidato) {
    return {
      rol: "CANDIDATO",
      nombre: candidato.nombre,
      apellido: candidato.apellido,
      nroCandidato: candidato.nroCandidato,
    };
  }

  const claims = obtenerClaimsToken();
  if (claims) {
    const rol = String(claims.rol ?? claims.role ?? "").toUpperCase();
    const sub = typeof claims.sub === "string" ? claims.sub : "CONSULTOR";
    if (rol.includes("CANDIDATO")) {
      return { rol: "CANDIDATO", nombre: sub, apellido: "" };
    }
    return { rol: "CONSULTOR", usuario: sub.toUpperCase() };
  }

  return null;
}

export function limpiarCookieRolSiSinSesion() {
  if (typeof window === "undefined") return;
  if (!obtenerToken()) {
    escribirCookieRol(null);
  }
}

export function suscribirSesion(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(EVENTO_SESION, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(EVENTO_SESION, callback);
    window.removeEventListener("storage", callback);
  };
}
