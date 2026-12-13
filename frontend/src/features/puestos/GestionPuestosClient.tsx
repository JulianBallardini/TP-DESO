"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DialogoMensaje } from "@/components/ui/DialogoMensaje";
import {
  BOTON_BUSCAR,
  BOTON_NEUTRO,
  BOTON_PRINCIPAL,
  CAMPO,
  CELDA,
  CELDA_ENCABEZADO,
  TABLA,
} from "@/components/ui/estilos";
import { ApiError } from "@/lib/apiClient";
import {
  buscarPuestos,
  LIMITES_PUESTO,
  type FiltrosPuesto,
} from "@/services/puestoService";
import type { PuestoDTO } from "@/types/puesto";

const FILTROS_VACIOS: FiltrosPuesto = { codigo: "", nombre: "", empresa: "" };

export function GestionPuestosClient() {
  const router = useRouter();
  const [filtros, setFiltros] = useState<FiltrosPuesto>(FILTROS_VACIOS);
  const [resultados, setResultados] = useState<PuestoDTO[] | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const versionBusqueda = useRef(0);

  const hayCriterio = Boolean(
    filtros.codigo?.trim() || filtros.nombre?.trim() || filtros.empresa?.trim(),
  );

  async function handleBuscar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (cargando) return;

    if (!hayCriterio) {
      setError("Debe ingresar al menos un criterio de búsqueda.");
      return;
    }

    const version = ++versionBusqueda.current;
    setCargando(true);
    try {
      const lista = await buscarPuestos(filtros);
      if (version !== versionBusqueda.current) return;
      setResultados(lista);
    } catch (err) {
      if (version !== versionBusqueda.current) return;
      setError(
        err instanceof ApiError
          ? err.message
          : "No se pudieron buscar los puestos. Verifique que el backend esté corriendo en localhost:8080.",
      );
    } finally {
      if (version === versionBusqueda.current) {
        setCargando(false);
      }
    }
  }

  function limpiar() {
    setFiltros(FILTROS_VACIOS);
    setResultados(null);
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <section>
        <header className="mb-7 flex flex-wrap items-center justify-between gap-4 border-b-2 border-slate-900/80 pb-4">
          <div className="space-y-0.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
              Catálogo de Puestos
            </p>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
              Gestionar Puestos
            </h1>
            <p className="text-xs text-slate-500">
              Busque puestos activos por código, nombre o empresa, o dé de alta nuevos puestos vacantes.
            </p>
          </div>

          <Link href="/" className={BOTON_NEUTRO}>
            <span>&larr;</span>
            <span>Menú principal</span>
          </Link>
        </header>

        <div className="space-y-8">
          <form onSubmit={(e) => void handleBuscar(e)} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-3">
              <div>
                <label htmlFor="filtro-puesto-codigo" className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Código
                </label>
                <input
                  id="filtro-puesto-codigo"
                  type="text"
                  maxLength={LIMITES_PUESTO.codigo}
                  value={filtros.codigo ?? ""}
                  onChange={(e) =>
                    setFiltros((prev) => ({ ...prev, codigo: e.target.value.toUpperCase() }))
                  }
                  placeholder="Ej: P001"
                  className={`${CAMPO} uppercase`}
                />
              </div>

              <div>
                <label htmlFor="filtro-puesto-nombre" className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Nombre
                </label>
                <input
                  id="filtro-puesto-nombre"
                  type="text"
                  maxLength={LIMITES_PUESTO.nombre}
                  value={filtros.nombre ?? ""}
                  onChange={(e) =>
                    setFiltros((prev) => ({ ...prev, nombre: e.target.value.toUpperCase() }))
                  }
                  placeholder="Ej: ANALISTA"
                  className={`${CAMPO} uppercase`}
                />
              </div>

              <div>
                <label htmlFor="filtro-puesto-empresa" className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Empresa
                </label>
                <input
                  id="filtro-puesto-empresa"
                  type="text"
                  maxLength={LIMITES_PUESTO.empresa}
                  value={filtros.empresa ?? ""}
                  onChange={(e) =>
                    setFiltros((prev) => ({ ...prev, empresa: e.target.value.toUpperCase() }))
                  }
                  placeholder="Ej: STARK INDUSTRIES"
                  className={`${CAMPO} uppercase`}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button type="submit" disabled={cargando} className={BOTON_BUSCAR}>
                <svg
                  className="h-4 w-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="2.2"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z"
                  />
                </svg>
                <span>{cargando ? "Buscando..." : "Buscar"}</span>
              </button>

              {(hayCriterio || resultados !== null) && (
                <button type="button" onClick={limpiar} className={BOTON_NEUTRO}>
                  Limpiar
                </button>
              )}
            </div>
          </form>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-800">
                Puestos encontrados:
                {resultados !== null && (
                  <span className="ml-2 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                    {resultados.length}
                  </span>
                )}
              </h2>
            </div>

            <div className="border-y border-slate-200">
              <div className="overflow-x-auto">
                <table className={TABLA}>
                  <thead>
                    <tr>
                      <th scope="col" className={CELDA_ENCABEZADO}>
                        Código
                      </th>
                      <th scope="col" className={CELDA_ENCABEZADO}>
                        Nombre
                      </th>
                      <th scope="col" className={CELDA_ENCABEZADO}>
                        Empresa
                      </th>
                      <th scope="col" className={CELDA_ENCABEZADO}>
                        Descripción
                      </th>
                      <th scope="col" className={CELDA_ENCABEZADO}>
                        Competencias requeridas
                      </th>
                      <th scope="col" className={CELDA_ENCABEZADO}>
                        Candidatos / Completas
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {resultados === null ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-500">
                          Ingrese al menos un criterio de búsqueda (código, nombre o empresa) y presione Buscar.
                        </td>
                      </tr>
                    ) : resultados.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-500">
                          No se encontraron puestos que coincidan con los criterios ingresados.
                        </td>
                      </tr>
                    ) : (
                      resultados.map((p) => (
                        <tr key={p.puestoId ?? p.codigo} className="transition-colors hover:bg-slate-50">
                          <td className={`${CELDA} font-mono text-xs font-semibold text-slate-900`}>
                            {p.codigo}
                          </td>
                          <td className={`${CELDA} font-semibold text-slate-800`}>{p.nombre}</td>
                          <td className={`${CELDA} text-xs font-medium text-slate-700`}>
                            {p.empresa}
                          </td>
                          <td className={`${CELDA} max-w-xs text-xs text-slate-600`}>
                            {p.descripcion ?? "-"}
                          </td>
                          <td className={CELDA}>
                            <div className="flex max-w-xs flex-wrap gap-1.5">
                              {p.caracteristicas.map((c) => (
                                <span
                                  key={c.codigoCompetencia}
                                  className="inline-flex items-center rounded-lg border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-900"
                                >
                                  {c.codigoCompetencia} (mín: {c.ponderacionMinima})
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className={`${CELDA} text-center text-xs font-semibold text-slate-700`}>
                            {p.cantidadCandidatos ?? 0} / {p.evaluacionesCompletas ?? 0}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6 border-t border-slate-100 pt-5">
            <button
              type="button"
              onClick={() => router.push("/consultores/puestos/nuevo")}
              className={BOTON_PRINCIPAL}
            >
              Nuevo
            </button>
          </div>
        </div>
      </section>

      {error && (
        <DialogoMensaje
          tipo="error"
          titulo="Error"
          texto={error}
          onAceptar={() => setError(null)}
        />
      )}
    </div>
  );
}
