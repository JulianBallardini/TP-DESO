"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FormularioAutenticacion } from "@/components/auth/FormularioAutenticacion";
import { BOTON_NEUTRO, BOTON_PRINCIPAL } from "@/components/ui/estilos";
import {
  obtenerSesionUsuario,
  suscribirSesion,
  type SesionUsuario,
} from "@/lib/session";
import { cerrarSesion } from "@/services/authService";

interface ModuloPrincipal {
  titulo: string;
  subtitulo: string;
  descripcion: string;
  href: string;
  colorIcono: string;
  accionesRapidas?: { label: string; href: string }[];
  icono: React.ReactNode;
}

const MODULOS_CONSULTOR: ModuloPrincipal[] = [
  {
    titulo: "Importar Candidatos",
    subtitulo: "Carga masiva desde archivo CSV",
    descripcion:
      "Importe candidatos nuevos, actualice datos existentes o realice bajas lógicas mediante un archivo CSV con validación todo o nada.",
    href: "/consultores/candidatos/importar",
    colorIcono: "border border-emerald-200 bg-emerald-100 text-emerald-800",
    icono: (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
        />
      </svg>
    ),
  },
  {
    titulo: "Evaluar Candidatos",
    subtitulo: "Asignación de puestos y generación de claves",
    descripcion:
      "Busque candidatos, asigne empresa y puesto de trabajo, verifique las competencias requeridas y genere claves de acceso con exportación de listado.",
    href: "/consultores/evaluar-candidatos",
    colorIcono: "border border-blue-200 bg-blue-100 text-blue-800",
    icono: (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"
        />
      </svg>
    ),
  },
  {
    titulo: "Gestionar Puestos",
    subtitulo: "Catálogo de puestos y competencias requeridas",
    descripcion:
      "Consulte puestos por código, nombre o empresa y dé de alta nuevos puestos vacantes con sus competencias y ponderaciones mínimas.",
    href: "/consultores/puestos",
    colorIcono: "border border-indigo-200 bg-indigo-100 text-indigo-800",
    accionesRapidas: [
      { label: "Consultar puestos", href: "/consultores/puestos" },
      { label: "+ Nuevo puesto", href: "/consultores/puestos/nuevo" },
    ],
    icono: (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
        />
      </svg>
    ),
  },
  {
    titulo: "Gestionar Competencias",
    subtitulo: "Catálogo de competencias evaluables",
    descripcion:
      "Consulte las competencias existentes por nombre y dé de alta nuevas competencias con código, nombre y descripción.",
    href: "/consultores/competencias",
    colorIcono: "border border-emerald-200 bg-emerald-100 text-emerald-800",
    accionesRapidas: [
      { label: "Consultar competencias", href: "/consultores/competencias" },
      { label: "+ Nueva competencia", href: "/consultores/competencias/nueva" },
    ],
    icono: (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
        />
      </svg>
    ),
  },
  {
    titulo: "Opciones de Respuesta",
    subtitulo: "Escalas de valoración para preguntas",
    descripcion:
      "Consulte las escalas de opciones de respuesta, cree nuevas escalas con sus ítems o modifique y elimine escalas sin uso.",
    href: "/consultores/opciones-respuesta",
    colorIcono: "border border-amber-200 bg-amber-100 text-amber-900",
    accionesRapidas: [
      { label: "Consultar escalas", href: "/consultores/opciones-respuesta" },
      { label: "+ Nueva escala", href: "/consultores/opciones-respuesta/nueva" },
    ],
    icono: (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M4 6h16M4 10h16M4 14h16M4 18h16"
        />
      </svg>
    ),
  },
  {
    titulo: "Gestionar Preguntas",
    subtitulo: "Banco de preguntas, ponderaciones y opciones",
    descripcion:
      "Consulte el banco de preguntas por competencia, factor y nombre. Cree nuevas preguntas, actualice sus ponderaciones o elimine registros existentes.",
    href: "/consultores/preguntas",
    colorIcono: "border border-blue-200 bg-blue-100 text-blue-800",
    accionesRapidas: [
      { label: "Consultar banco", href: "/consultores/preguntas" },
      { label: "+ Nueva pregunta", href: "/consultores/preguntas/nueva" },
    ],
    icono: (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
        />
      </svg>
    ),
  },
  {
    titulo: "Emitir Orden de Mérito",
    subtitulo: "Calificación de candidatos y reporte oficial",
    descripcion:
      "Filtre puestos por código, nombre y empresa, seleccione las evaluaciones a incluir y emita el informe completo clasificado por puntaje alcanzado y estado.",
    href: "/consultores/orden-merito",
    colorIcono: "border border-amber-200 bg-amber-100 text-amber-900",
    icono: (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
        />
      </svg>
    ),
  },
];

const CHIP_ACCION =
  "inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 transition-colors hover:border-blue-300 hover:bg-blue-100 hover:text-blue-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-300";

export default function MenuInicioPage() {
  const [sesion, setSesion] = useState<SesionUsuario | null>(null);
  const [hidratado, setHidratado] = useState(false);

  useEffect(() => {
    const actualizar = () => {
      setSesion(obtenerSesionUsuario());
      setHidratado(true);
    };
    actualizar();
    return suscribirSesion(actualizar);
  }, []);

  if (!hidratado) {
    return null;
  }

  if (sesion?.rol === "CANDIDATO") {
    const nombreCompleto = [sesion.nombre, sesion.apellido].filter(Boolean).join(" ");
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <section className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
            Sesión de Candidato Activa
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">
            Evaluación de Competencias
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Se encuentra identificado como <strong>{nombreCompleto}</strong>. Su perfil posee
            autorización exclusivamente para realizar su cuestionario asignado.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link href="/cuestionario" className={BOTON_PRINCIPAL}>
              <span>Ir a Completar Cuestionario</span>
              <span aria-hidden>&rarr;</span>
            </Link>
            <button
              type="button"
              onClick={() => void cerrarSesion()}
              className={BOTON_NEUTRO}
            >
              Cambiar de usuario / Salir
            </button>
          </div>
        </section>
      </div>
    );
  }

  if (sesion?.rol === "CONSULTOR") {
    return (
      <div className="space-y-10">
        <section className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-7">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
              Perfil Consultor · {sesion.usuario}
            </p>
            <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-slate-900">
              Panel Principal
            </h1>
            <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-slate-600">
              Administre el banco de preguntas por competencia, asigne evaluaciones a candidatos con
              generación de claves de acceso y emita el orden de mérito para cada puesto vacante.
            </p>
          </div>
        </section>

        <section>
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Módulos operativos del Consultor
            </h2>
            <span className="text-xs font-medium text-slate-500">
              Seleccione una sección para comenzar
            </span>
          </div>
          <div className="border-t-2 border-slate-900/80">
            {MODULOS_CONSULTOR.map((mod) => (
              <article
                key={mod.href}
                className="-mx-2 flex flex-wrap items-center justify-between gap-6 rounded-lg border-b border-slate-200 px-2 py-6 transition-colors hover:bg-slate-100/50"
              >
                <div className="flex items-start gap-4">
                  <div
                    className={`mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${mod.colorIcono}`}
                  >
                    {mod.icono}
                  </div>
                  <div className="max-w-xl space-y-1">
                    <h3 className="text-lg font-bold tracking-tight text-slate-900">
                      {mod.titulo}
                    </h3>
                    <p className="text-xs font-semibold text-slate-600">{mod.subtitulo}</p>
                    <p className="pt-0.5 text-sm leading-relaxed text-slate-600">
                      {mod.descripcion}
                    </p>
                  </div>
                </div>

                {mod.accionesRapidas ? (
                  <div className="flex flex-wrap items-center gap-2.5">
                    {mod.accionesRapidas.map((acc) => (
                      <Link key={acc.href} href={acc.href} className={CHIP_ACCION}>
                        {acc.label}
                      </Link>
                    ))}
                  </div>
                ) : (
                  <Link href={mod.href} className={BOTON_PRINCIPAL}>
                    <span>Ingresar</span>
                    <span aria-hidden>&rarr;</span>
                  </Link>
                )}
              </article>
            ))}
          </div>
        </section>
      </div>
    );
  }

  return (
    <FormularioAutenticacion
      onLoginConsultorExitoso={() => setSesion(obtenerSesionUsuario())}
    />
  );
}
