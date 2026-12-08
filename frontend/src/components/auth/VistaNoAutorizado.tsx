"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { BOTON_PRINCIPAL } from "@/components/ui/estilos";
import {
  obtenerSesionUsuario,
  suscribirSesion,
  type RolUsuario,
  type SesionUsuario,
} from "@/lib/session";

interface VistaNoAutorizadoProps {
  rolRequerido?: RolUsuario;
}

export function VistaNoAutorizado({ rolRequerido }: VistaNoAutorizadoProps) {
  const pathname = usePathname();
  const [sesion, setSesion] = useState<SesionUsuario | null>(null);

  useEffect(() => {
    const actualizar = () => setSesion(obtenerSesionUsuario());
    actualizar();
    return suscribirSesion(actualizar);
  }, []);

  const rolEfectivo: RolUsuario =
    rolRequerido ?? (pathname.startsWith("/cuestionario") ? "CANDIDATO" : "CONSULTOR");

  const requiereConsultor = rolEfectivo === "CONSULTOR";
  const titulo = requiereConsultor
    ? "Se requiere iniciar sesión como Consultor"
    : "Se requiere iniciar sesión como Candidato";

  let descripcion: string;
  if (sesion?.rol === "CANDIDATO" && requiereConsultor) {
    descripcion =
      "Su sesión actual corresponde a un Candidato y únicamente posee permisos para completar su cuestionario asignado.";
  } else if (sesion?.rol === "CONSULTOR" && !requiereConsultor) {
    descripcion =
      "Su sesión actual corresponde a un Consultor. Esta sección está reservada exclusivamente para candidatos realizando un cuestionario.";
  } else {
    descripcion = requiereConsultor
      ? "No posee permisos para acceder a esta sección sin haberse autenticado previamente con un perfil de Consultor."
      : "No posee permisos para acceder al cuestionario sin haberse autenticado previamente con sus credenciales de Candidato.";
  }

  return (
    <div className="mx-auto max-w-xl py-10">
      <section className="overflow-hidden rounded-2xl border border-amber-200 bg-white shadow-sm">
        <header className="border-b border-amber-200 bg-amber-100/80 px-6 py-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-amber-900">
            Error 401 · No autorizado
          </p>
          <h1 className="mt-0.5 text-lg font-extrabold tracking-tight text-amber-950">
            {titulo}
          </h1>
        </header>

        <div className="space-y-5 p-6">
          <p className="text-sm leading-relaxed text-slate-700">{descripcion}</p>

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-4">
            {sesion?.rol === "CANDIDATO" ? (
              <Link href="/cuestionario" className={BOTON_PRINCIPAL}>
                <span>Ir a mi cuestionario</span>
                <span aria-hidden>&rarr;</span>
              </Link>
            ) : sesion?.rol === "CONSULTOR" ? (
              <Link href="/" className={BOTON_PRINCIPAL}>
                <span>Ir al Panel Principal</span>
                <span aria-hidden>&rarr;</span>
              </Link>
            ) : (
              <Link href="/" className={BOTON_PRINCIPAL}>
                <span>Ir a iniciar sesión</span>
                <span aria-hidden>&rarr;</span>
              </Link>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
