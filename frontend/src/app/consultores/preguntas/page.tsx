"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { DialogoMensaje, type TipoDialogo } from "@/components/ui/DialogoMensaje";
import {
  BOTON_ADVERTENCIA,
  BOTON_BUSCAR,
  BOTON_DESTRUCTIVO,
  BOTON_NEUTRO,
  BOTON_PRINCIPAL,
  CAMPO,
} from "@/components/ui/estilos";
import ModalEditarPregunta from "@/features/preguntas/ModalEditarPregunta";
import { ApiError } from "@/lib/apiClient";
import {
  listarCompetenciasCatalogo,
  listarFactoresCatalogo,
} from "@/services/catalogoService";
import {
  buscarPreguntas,
  eliminarPregunta,
  type FiltrosPregunta,
} from "@/services/preguntaService";
import type { CompetenciaDTO } from "@/types/competencia";
import type { FactorDTO } from "@/types/factor";
import type { PreguntaDTO } from "@/types/pregunta";

const FILTROS_VACIOS: FiltrosPregunta = { competencia: "", factor: "", pregunta: "" };

export default function GestionPreguntasPage() {
  return (
    <AuthGuard rolRequerido="CONSULTOR">
      <GestionPreguntasContenido />
    </AuthGuard>
  );
}

function GestionPreguntasContenido() {
  const router = useRouter();
  const [filtros, setFiltros] = useState<FiltrosPregunta>(FILTROS_VACIOS);
  const [competencias, setCompetencias] = useState<CompetenciaDTO[]>([]);
  const [factores, setFactores] = useState<FactorDTO[]>([]);
  const [resultados, setResultados] = useState<PreguntaDTO[] | null>(null);
  const [seleccion, setSeleccion] = useState<PreguntaDTO | null>(null);
  const [editando, setEditando] = useState<PreguntaDTO | null>(null);
  const [confirmarBaja, setConfirmarBaja] = useState<PreguntaDTO | null>(null);
  const [eliminando, setEliminando] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [ultimosFiltros, setUltimosFiltros] = useState<FiltrosPregunta | null>(null);
  const [dialogo, setDialogo] = useState<{
    tipo: TipoDialogo;
    titulo?: string;
    texto: string;
  } | null>(null);
  const versionBusqueda = useRef(0);

  useEffect(() => {
    Promise.all([listarCompetenciasCatalogo(), listarFactoresCatalogo()])
      .then(([comps, facts]) => {
        setCompetencias(comps);
        setFactores(facts);
      })
      .catch((e) => {
        setDialogo({
          tipo: "error",
          texto:
            e instanceof ApiError
              ? e.message
              : "No se pudieron cargar los filtros de búsqueda. Verifique que el backend esté corriendo en localhost:8080.",
        });
      });
  }, []);

  const factoresVisibles = filtros.competencia
    ? factores.filter((f) => f.nombreCompetencia === filtros.competencia)
    : factores;

  const hayCriterioBusqueda = Object.values(filtros).some((v) => v.trim() !== "");

  const buscar = async (criterios: FiltrosPregunta = filtros, confirmacion?: string) => {
    const hayFiltro = Object.values(criterios).some((v) => v.trim() !== "");
    if (!hayFiltro) {
      setDialogo({
        tipo: "error",
        texto: "Debe ingresar al menos un criterio de búsqueda.",
      });
      return;
    }

    const version = ++versionBusqueda.current;
    setCargando(true);
    try {
      const coincidencias = await buscarPreguntas(criterios);
      if (version !== versionBusqueda.current) return;
      setUltimosFiltros(criterios);
      setResultados(coincidencias);
      setSeleccion(null);
      if (confirmacion) {
        setDialogo({ tipo: "exito", texto: confirmacion });
      }
    } catch (e) {
      if (version !== versionBusqueda.current) return;
      if (confirmacion) {
        setResultados(null);
        setDialogo({
          tipo: "error",
          texto: "El cambio se guardó, pero no se pudo actualizar la grilla. Vuelva a buscar.",
        });
        return;
      }
      setDialogo({
        tipo: "error",
        texto: e instanceof ApiError ? e.message : "Error al buscar preguntas.",
      });
    } finally {
      if (version === versionBusqueda.current) {
        setCargando(false);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void buscar();
  };

  const confirmarEliminar = async () => {
    if (!confirmarBaja || eliminando) return;
    const { idPregunta, nombre } = confirmarBaja;
    setEliminando(true);
    try {
      await eliminarPregunta(idPregunta);
      setConfirmarBaja(null);
      setSeleccion(null);
      await buscar(
        ultimosFiltros ?? filtros,
        `Los datos de la pregunta ${nombre} han sido eliminados del sistema.`,
      );
    } catch (e) {
      setConfirmarBaja(null);
      setDialogo({
        tipo: "error",
        texto: e instanceof ApiError ? e.message : "No se pudo eliminar la pregunta.",
      });
    } finally {
      setEliminando(false);
    }
  };

  const limpiar = () => {
    versionBusqueda.current++;
    setFiltros(FILTROS_VACIOS);
    setUltimosFiltros(null);
    setResultados(null);
    setSeleccion(null);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <section>
        <header className="mb-7 flex flex-wrap items-center justify-between gap-4 border-b-2 border-slate-900/80 pb-4">
          <div className="space-y-0.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
              Banco de Preguntas
            </p>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
              Gestionar Preguntas
            </h1>
            <p className="text-xs text-slate-500">
              Filtre por competencia, factor o nombre para consultar, dar de baja, modificar o crear preguntas.
            </p>
          </div>

          <Link href="/" className={BOTON_NEUTRO}>
            <span>&larr;</span>
            <span>Menú principal</span>
          </Link>
        </header>

        <div className="space-y-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="filtro-competencia"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Competencia
                </label>
                <select
                  id="filtro-competencia"
                  value={filtros.competencia}
                  onChange={(e) =>
                    setFiltros({ ...filtros, competencia: e.target.value, factor: "" })
                  }
                  className={CAMPO}
                >
                  <option value="">Seleccionar competencia</option>
                  {competencias.map((c) => (
                    <option key={c.codigo} value={c.nombre}>
                      {c.nombre}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="filtro-nombre"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Nombre de pregunta
                </label>
                <input
                  id="filtro-nombre"
                  type="text"
                  maxLength={150}
                  value={filtros.pregunta}
                  onChange={(e) =>
                    setFiltros({ ...filtros, pregunta: e.target.value.toUpperCase() })
                  }
                  placeholder="Nombre de la pregunta"
                  className={`${CAMPO} uppercase`}
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="filtro-factor"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Factor
                </label>
                <select
                  id="filtro-factor"
                  value={filtros.factor}
                  onChange={(e) => setFiltros({ ...filtros, factor: e.target.value })}
                  className={CAMPO}
                >
                  <option value="">Seleccionar factor</option>
                  {factoresVisibles.map((f) => (
                    <option key={f.codigo} value={f.nombre}>
                      {f.nombre}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-end gap-3">
                <button
                  type="submit"
                  disabled={!hayCriterioBusqueda || cargando}
                  className={BOTON_BUSCAR}
                >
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
                {(hayCriterioBusqueda || resultados !== null) && (
                  <button type="button" onClick={limpiar} className={BOTON_NEUTRO}>
                    Limpiar
                  </button>
                )}
              </div>
            </div>
          </form>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-800">
                Resultados:
                {resultados !== null && (
                  <span className="ml-2 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                    {resultados.length}
                  </span>
                )}
              </h2>
              {seleccion && (
                <span className="text-xs font-medium text-blue-600">
                  Seleccionada: <strong>{seleccion.nombre}</strong>
                </span>
              )}
            </div>

            <div className="border-y border-slate-200">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-semibold text-slate-600">
                      <th className="px-4 py-3">Competencia</th>
                      <th className="px-4 py-3">Factor</th>
                      <th className="px-4 py-3">Nombre</th>
                      <th className="px-4 py-3">Enunciado</th>
                      <th className="w-16 px-4 py-3 text-center">
                        <span className="sr-only">Seleccionar</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {resultados === null ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-10 text-center text-sm text-slate-500">
                          Complete al menos un filtro de búsqueda y presione <strong>Buscar</strong> para listar las preguntas.
                        </td>
                      </tr>
                    ) : resultados.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-10 text-center text-sm text-slate-500">
                          No se encontraron preguntas que coincidan con los filtros ingresados.
                        </td>
                      </tr>
                    ) : (
                      resultados.map((p) => {
                        const seleccionada = seleccion?.idPregunta === p.idPregunta;
                        return (
                          <tr
                            key={p.idPregunta}
                            onClick={() => setSeleccion(p)}
                            className={`cursor-pointer transition-colors ${
                              seleccionada ? "bg-blue-50/90" : "hover:bg-slate-50"
                            }`}
                          >
                            <td className="px-4 py-3 font-medium text-slate-800">
                              {p.nombreCompetencia}
                            </td>
                            <td className="px-4 py-3 text-slate-700">{p.nombreFactor}</td>
                            <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900">
                              {p.nombre}
                            </td>
                            <td className="max-w-md truncate px-4 py-3 text-xs text-slate-500">
                              {p.textoPregunta}
                            </td>
                            <td className="px-4 py-3 text-center">
                              <input
                                type="radio"
                                name="pregunta-seleccionada"
                                checked={seleccionada}
                                onChange={() => setSeleccion(p)}
                                aria-label={`Seleccionar pregunta ${p.nombre}`}
                                className="h-4 w-4 cursor-pointer accent-blue-600"
                              />
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6 border-t border-slate-100 pt-5">
            <button
              type="button"
              disabled={!seleccion}
              onClick={() => seleccion && setConfirmarBaja(seleccion)}
              className={BOTON_DESTRUCTIVO}
            >
              Eliminar
            </button>

            <button
              type="button"
              disabled={!seleccion}
              onClick={() => seleccion && setEditando(seleccion)}
              className={BOTON_ADVERTENCIA}
            >
              Modificar
            </button>

            <button
              type="button"
              onClick={() => router.push("/consultores/preguntas/nueva")}
              className={BOTON_PRINCIPAL}
            >
              Nuevo
            </button>
          </div>
        </div>
      </section>

      {editando && (
        <ModalEditarPregunta
          pregunta={editando}
          onCancelar={() => setEditando(null)}
          onGuardada={() => {
            const nombreEditado = editando.nombre;
            setEditando(null);
            setSeleccion(null);
            void buscar(
              ultimosFiltros ?? filtros,
              `La pregunta ${nombreEditado} ha sido modificada con éxito.`,
            );
          }}
        />
      )}

      {confirmarBaja && (
        <DialogoMensaje
          tipo="advertencia"
          titulo="Advertencia"
          texto={`Los datos de la pregunta ${confirmarBaja.nombre} serán eliminados del sistema.`}
          textoCancelar="Cancelar"
          textoAceptar={eliminando ? "Eliminando..." : "Aceptar"}
          onCancelar={() => !eliminando && setConfirmarBaja(null)}
          onAceptar={() => void confirmarEliminar()}
        />
      )}

      {dialogo && (
        <DialogoMensaje
          tipo={dialogo.tipo}
          titulo={dialogo.titulo}
          texto={dialogo.texto}
          onAceptar={() => setDialogo(null)}
        />
      )}
    </div>
  );
}
