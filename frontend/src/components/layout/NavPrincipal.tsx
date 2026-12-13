"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  obtenerSesionUsuario,
  suscribirSesion,
  type SesionUsuario,
} from "@/lib/session";
import { cerrarSesion } from "@/services/authService";

const NAV_LINKS_CONSULTOR = [
  { href: "/consultores/candidatos/importar", label: "Candidatos" },
  { href: "/consultores/puestos", label: "Puestos" },
  { href: "/consultores/competencias", label: "Competencias" },
  { href: "/consultores/opciones-respuesta", label: "Opciones" },
  { href: "/consultores/preguntas", label: "Preguntas" },
  { href: "/consultores/evaluar-candidatos", label: "Evaluar" },
  { href: "/consultores/orden-merito", label: "Orden de Mérito" },
];

const LINK_BASE =
  "inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-2 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400";

function claseLink(activo: boolean): string {
  return activo
    ? "border border-blue-200 bg-blue-100/80 text-blue-900"
    : "border border-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-900";
}

/**
 * Navegación del header según el perfil autenticado:
 * - Sin sesión activa: no muestra opciones ni menú.
 * - Candidato: únicamente identifica al candidato y permite salir.
 * - Consultor: muestra los módulos del perfil Consultor, usuario y botón Salir.
 */
export function NavPrincipal() {
  const pathname = usePathname();
  const router = useRouter();
  const [sesion, setSesion] = useState<SesionUsuario | null>(null);
  const [abierto, setAbierto] = useState(false);
  const [rutaAnterior, setRutaAnterior] = useState(pathname);

  if (rutaAnterior !== pathname) {
    setRutaAnterior(pathname);
    setAbierto(false);
  }

  useEffect(() => {
    const actualizar = () => setSesion(obtenerSesionUsuario());
    actualizar();
    return suscribirSesion(actualizar);
  }, []);

  useEffect(() => {
    if (!abierto) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setAbierto(false);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [abierto]);

  async function handleSalir() {
    setAbierto(false);
    await cerrarSesion();
    router.push("/");
  }

  if (!sesion) return null;

  if (sesion.rol === "CANDIDATO") {
    const etiquetaCandidato =
      [sesion.nombre, sesion.apellido].filter(Boolean).join(" ") || "En evaluación";

    return (
      <div className="flex items-center gap-3">
        <span className="hidden rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 sm:inline-flex">
          Candidato: {etiquetaCandidato}
        </span>
        <button
          type="button"
          onClick={() => void handleSalir()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
        >
          Salir
        </button>
      </div>
    );
  }

  return (
    <>
      {/* Desktop */}
      <nav aria-label="Navegación principal" className="hidden items-center gap-1 lg:flex">
        {NAV_LINKS_CONSULTOR.map((item) => {
          const activo = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={activo ? "page" : undefined}
              className={`${LINK_BASE} ${claseLink(activo)}`}
            >
              <span>{item.label}</span>
            </Link>
          );
        })}

        <div className="ml-2 flex items-center gap-2 border-l border-slate-200 pl-3">
          <span className="rounded-xl border border-slate-200 bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700">
            {sesion.usuario}
          </span>
          <button
            type="button"
            onClick={() => void handleSalir()}
            className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-800 transition-colors hover:bg-red-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
          >
            Salir
          </button>
        </div>
      </nav>

      {/* Botón del menú móvil */}
      <button
        type="button"
        aria-expanded={abierto}
        aria-controls="menu-movil"
        aria-label={abierto ? "Cerrar menú de navegación" : "Abrir menú de navegación"}
        onClick={() => setAbierto((v) => !v)}
        className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-600 transition-colors hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 lg:hidden"
      >
        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" aria-hidden>
          {abierto ? (
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 6l12 12M6 18L18 6" />
          ) : (
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 7h16M4 12h16M4 17h16" />
          )}
        </svg>
      </button>

      {/* Panel móvil */}
      {abierto && (
        <nav
          id="menu-movil"
          aria-label="Navegación móvil"
          className="w-full border-t border-slate-100 pt-2 lg:hidden"
        >
          <ul className="flex flex-col gap-1">
            {NAV_LINKS_CONSULTOR.map((item) => {
              const activo = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={activo ? "page" : undefined}
                    onClick={() => setAbierto(false)}
                    className={`${LINK_BASE} w-full justify-between ${claseLink(activo)}`}
                  >
                    <span>{item.label}</span>
                  </Link>
                </li>
              );
            })}
            <li className="mt-1 flex items-center justify-between border-t border-slate-100 pt-2">
              <span className="px-2 text-xs font-bold text-slate-600">
                Consultor: {sesion.usuario}
              </span>
              <button
                type="button"
                onClick={() => void handleSalir()}
                className="rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-800"
              >
                Salir
              </button>
            </li>
          </ul>
        </nav>
      )}
    </>
  );
}
