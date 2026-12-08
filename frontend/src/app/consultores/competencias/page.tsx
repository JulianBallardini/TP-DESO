"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthGuard } from "@/components/auth/AuthGuard";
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
import { buscarCompetencias } from "@/services/competenciaService";
import type { CompetenciaDTO } from "@/types/competencia";

export default function CompetenciasPage() {
  return (
    <AuthGuard rolRequerido="CONSULTOR">
      <CompetenciasContenido />
    </AuthGuard>
  );
}

function CompetenciasContenido() {
  const router = useRouter();
  const [nombre, setNombre] = useState("");
  const [resultados, setResultados] = useState<CompetenciaDTO[] | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const versionBusqueda = useRef(0);

  const ejecutarBusqueda = useCallback(async (criterio: string) => {
    const version = ++versionBusqueda.current;
    setCargando(true);
    try {
      const lista = await buscarCompetencias(criterio);
      if (version !== versionBusqueda.current) return;
      setResultados(lista);
    } catch (e) {
      if (version !== versionBusqueda.current) return;
      setError(
        e instanceof ApiError
          ? e.message
          : "No se pudieron cargar las competencias. Verifique que el backend esté corriendo en localhost:8080.",
      );
    } finally {
      if (version === versionBusqueda.current) {
        setCargando(false);
      }
    }
  }, []);

  useEffect(() => {
    void ejecutarBusqueda("");
  }, [ejecutarBusqueda]);

  function handleBuscar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    void ejecutarBusqueda(nombre);
  }

  function limpiar() {
    setNombre("");
    void ejecutarBusqueda("");
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <section>
        <header className="mb-7 flex flex-wrap items-center justify-between gap-4 border-b-2 border-slate-900/80 pb-4">
          <div className="space-y-0.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
              Catálogo de Competencias
            </p>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
              Gestionar Competencias
            </h1>
            <p className="text-xs text-slate-500">
              Busque competencias por nombre o dé de alta nuevas competencias en el sistema.
            </p>
          </div>

          <Link href="/" className={BOTON_NEUTRO}>
            <span>&larr;</span>
            <span>Menú principal</span>
          </Link>
        </header>

        <div className="space-y-8">
          <form onSubmit={handleBuscar} className="space-y-2">
            <label htmlFor="filtro-comp-nombre" className="block text-sm font-semibold text-slate-700">
              Nombre
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <div className="min-w-64 flex-1">
                <input
                  id="filtro-comp-nombre"
                  type="text"
                  maxLength={100}
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value.toUpperCase())}
                  placeholder="Ingrese un nombre o deje vacío para listar todas"
                  className={`${CAMPO} uppercase`}
                />
              </div>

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

              {nombre.trim() !== "" && (
                <button type="button" onClick={limpiar} className={BOTON_NEUTRO}>
                  Limpiar
                </button>
              )}
            </div>
          </form>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-800">
                Competencias registradas:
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
                        Descripción
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {resultados === null ? (
                      <tr>
                        <td colSpan={3} className="px-4 py-10 text-center text-sm text-slate-500">
                          Cargando competencias...
                        </td>
                      </tr>
                    ) : resultados.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="px-4 py-10 text-center text-sm text-slate-500">
                          No se encontraron competencias que coincidan con el nombre ingresado.
                        </td>
                      </tr>
                    ) : (
                      resultados.map((c) => (
                        <tr key={c.codigo} className="transition-colors hover:bg-slate-50">
                          <td className={`${CELDA} font-mono text-xs font-semibold text-slate-900`}>
                            {c.codigo}
                          </td>
                          <td className={`${CELDA} font-semibold text-slate-800`}>{c.nombre}</td>
                          <td className={`${CELDA} max-w-lg text-xs text-slate-600`}>
                            {c.descripcion ?? "-"}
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
              onClick={() => router.push("/consultores/competencias/nueva")}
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
