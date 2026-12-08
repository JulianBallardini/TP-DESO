"use client";

import { useEffect, useState, type ReactNode } from "react";
import { VistaNoAutorizado } from "@/components/auth/VistaNoAutorizado";
import {
  limpiarCookieRolSiSinSesion,
  obtenerSesionUsuario,
  suscribirSesion,
  type RolUsuario,
  type SesionUsuario,
} from "@/lib/session";

interface AuthGuardProps {
  rolRequerido: RolUsuario;
  children: ReactNode;
}

/**
 * Guard cliente que protege rutas según el perfil autenticado.
 * No monta `children` hasta confirmar hidratación y rol válido, evitando
 * llamadas API no autorizadas y parpadeos de contenido protegido.
 */
export function AuthGuard({ rolRequerido, children }: AuthGuardProps) {
  const [hidratado, setHidratado] = useState(false);
  const [sesion, setSesion] = useState<SesionUsuario | null>(null);

  useEffect(() => {
    const actualizar = () => {
      limpiarCookieRolSiSinSesion();
      setSesion(obtenerSesionUsuario());
      setHidratado(true);
    };
    actualizar();
    return suscribirSesion(actualizar);
  }, []);

  if (!hidratado) {
    return null;
  }

  if (!sesion || sesion.rol !== rolRequerido) {
    return <VistaNoAutorizado rolRequerido={rolRequerido} />;
  }

  return <>{children}</>;
}
