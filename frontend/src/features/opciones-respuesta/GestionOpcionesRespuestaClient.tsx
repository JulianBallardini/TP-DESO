"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DialogoMensaje, type TipoDialogo } from "@/components/ui/DialogoMensaje";
import {
  BOTON_ADVERTENCIA,
  BOTON_BUSCAR,
  BOTON_DESTRUCTIVO,
  BOTON_NEUTRO,
  BOTON_PRINCIPAL,
  CAMPO,
  CELDA,
  CELDA_ENCABEZADO,
  TABLA,
} from "@/components/ui/estilos";
import { ModalEditarOpcionRespuesta } from "@/features/opciones-respuesta/ModalEditarOpcionRespuesta";
import { ApiError } from "@/lib/apiClient";
import {
  buscarOpcionesRespuesta,
  eliminarOpcionRespuesta,
  LIMITES_OPCION_RESPUESTA,
  validarOpcionRespuestaEnUso,
} from "@/services/opcionRespuestaService";
import type { OpcionRespuestaDTO } from "@/types/opcionRespuesta";

export function GestionOpcionesRespuestaClient() {
  const router = useRouter();
  const [nombre, setNombre] = useState("");
  const [resultados, setResultados] = useState<OpcionRespuestaDTO[] | null>(null);
  const [seleccion, setSeleccion] = useState<OpcionRespuestaDTO | null>(null);
  const [editando, setEditando] = useState<OpcionRespuestaDTO | null>(null);
  const [confirmarBaja, setConfirmarBaja] = useState<OpcionRespuestaDTO | null>(null);
  const [eliminando, setEliminando] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [ultimoFiltro, setUltimoFiltro] = useState("");
  const [dialogo, setDialogo] = useState<{
    tipo: TipoDialogo;
    titulo?: string;
    texto: string;
  } | null>(null);
  const versionBusqueda = useRef(0);

  const ejecutarBusqueda = useCallback(async (criterio: string, confirmacion?: string) => {
    const version = ++versionBusqueda.current;
    setCargando(true);
    try {
      const lista = await buscarOpcionesRespuesta(criterio);
      if (version !== versionBusqueda.current) return;
      setUltimoFiltro(criterio);
      setResultados(lista);
      setSeleccion(null);
      if (confirmacion) {
        setDialogo({ tipo: "exito", texto: confirmacion });
      }
    } catch (err) {
      if (version !== versionBusqueda.current) return;
      if (confirmacion) {
        setResultados(null);
        setDialogo({
          tipo: "error",
          texto: "La operación se completó, pero no se pudo actualizar la tabla. Vuelva a buscar.",
        });
        return;
      }
      setDialogo({
        tipo: "error",
        texto:
          err instanceof ApiError
            ? err.message
            : "No se pudieron cargar las opciones de respuesta. Verifique que el backend esté corriendo en localhost:8080.",
      });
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

  async function solicitarEliminar() {
    if (!seleccion) {
      setDialogo({
        tipo: "advertencia",
        texto: "Debe seleccionar una opción de respuesta para eliminar.",
      });
      return;
    }

    try {
      const enUso = await validarOpcionRespuestaEnUso(seleccion.id);
      if (enUso) {
        setDialogo({
          tipo: "error",
          titulo: "No se puede eliminar",
          texto: `La escala "${seleccion.nombre}" está siendo utilizada por una o más preguntas y no puede eliminarse.`,
        });
        return;
      }
      setConfirmarBaja(seleccion);
    } catch (err) {
      setDialogo({
        tipo: "error",
        texto:
          err instanceof ApiError
            ? err.message
            : "No se pudo verificar si la opción de respuesta está en uso.",
      });
    }
  }

  async function confirmarEliminacion() {
    if (!confirmarBaja || eliminando) return;
    setEliminando(true);
    try {
      await eliminarOpcionRespuesta(confirmarBaja.id);
      const nombreEliminada = confirmarBaja.nombre;
      setConfirmarBaja(null);
      await ejecutarBusqueda(
        ultimoFiltro,
        `La escala "${nombreEliminada}" se eliminó correctamente.`,
      );
    } catch (err) {
      setConfirmarBaja(null);
      setDialogo({
        tipo: "error",
        texto:
          err instanceof ApiError
            ? err.message
            : "No se pudo eliminar la opción de respuesta.",
      });
    } finally {
      setEliminando(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <section>
        <header className="mb-7 flex flex-wrap items-center justify-between gap-4 border-b-2 border-slate-900/80 pb-4">
          <div className="space-y-0.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
              Catálogo de Escalas
            </p>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
              Gestionar Opciones de Respuesta
            </h1>
            <p className="text-xs text-slate-500">
              Busque escalas de respuesta, cree nuevas escalas con sus ítems o modifique y elimine las disponibles.
            </p>
          </div>

          <Link href="/" className={BOTON_NEUTRO}>
            <span>&larr;</span>
            <span>Menú principal</span>
          </Link>
        </header>

        <div className="space-y-8">
          <form onSubmit={handleBuscar} className="space-y-2">
            <label htmlFor="filtro-opcion-nombre" className="block text-sm font-semibold text-slate-700">
              Nombre
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <div className="min-w-64 flex-1">
                <input
                  id="filtro-opcion-nombre"
                  type="text"
                  maxLength={LIMITES_OPCION_RESPUESTA.nombre}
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
                Opciones de respuesta registradas:
                {resultados !== null && (
                  <span className="ml-2 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                    {resultados.length}
                  </span>
                )}
              </h2>
              {seleccion && (
                <span className="text-xs font-semibold text-blue-800">
                  Seleccionada: {seleccion.nombre}
                </span>
              )}
            </div>

            <div className="border-y border-slate-200">
              <div className="overflow-x-auto">
                <table className={TABLA}>
                  <thead>
                    <tr>
                      <th scope="col" className={`${CELDA_ENCABEZADO} w-10`}>
                        Sel.
                      </th>
                      <th scope="col" className={CELDA_ENCABEZADO}>
                        Nombre
                      </th>
                      <th scope="col" className={CELDA_ENCABEZADO}>
                        Descripción
                      </th>
                      <th scope="col" className={CELDA_ENCABEZADO}>
                        Ítems
                      </th>
                      <th scope="col" className={CELDA_ENCABEZADO}>
                        Valores de la escala
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {resultados === null ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-10 text-center text-sm text-slate-500">
                          Cargando opciones de respuesta...
                        </td>
                      </tr>
                    ) : resultados.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-10 text-center text-sm text-slate-500">
                          No se encontraron opciones de respuesta que coincidan con la búsqueda.
                        </td>
                      </tr>
                    ) : (
                      resultados.map((op) => {
                        const elegida = seleccion?.id === op.id;
                        const itemsOrdenados = [...op.items].sort((a, b) => a.orden - b.orden);
                        return (
                          <tr
                            key={op.id}
                            onClick={() => setSeleccion(op)}
                            className={`cursor-pointer transition-colors ${
                              elegida ? "bg-blue-50/80" : "hover:bg-slate-50"
                            }`}
                          >
                            <td className={CELDA}>
                              <input
                                type="radio"
                                name="opcion-seleccionada"
                                aria-label={`Seleccionar ${op.nombre}`}
                                checked={elegida}
                                onChange={() => setSeleccion(op)}
                                className="h-4 w-4 accent-blue-600"
                              />
                            </td>
                            <td className={`${CELDA} font-semibold text-slate-900`}>
                              {op.nombre}
                            </td>
                            <td className={`${CELDA} max-w-xs text-xs text-slate-600`}>
                              {op.descripcion ?? "-"}
                            </td>
                            <td className={`${CELDA} text-center text-xs font-semibold text-slate-700`}>
                              {itemsOrdenados.length}
                            </td>
                            <td className={CELDA}>
                              <div className="flex max-w-md flex-wrap gap-1.5">
                                {itemsOrdenados.map((item) => (
                                  <span
                                    key={item.orden}
                                    className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700"
                                  >
                                    {item.orden}. {item.descripcion}
                                  </span>
                                ))}
                              </div>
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

          <div className="flex flex-wrap items-center justify-center gap-4 border-t border-slate-100 pt-5">
            <button
              type="button"
              onClick={() => router.push("/consultores/opciones-respuesta/nueva")}
              className={BOTON_PRINCIPAL}
            >
              Nuevo
            </button>
            <button
              type="button"
              disabled={!seleccion}
              onClick={() => {
                if (seleccion) setEditando(seleccion);
              }}
              className={BOTON_ADVERTENCIA}
            >
              Modificar
            </button>
            <button
              type="button"
              disabled={!seleccion || eliminando}
              onClick={() => void solicitarEliminar()}
              className={BOTON_DESTRUCTIVO}
            >
              {eliminando ? "Eliminando..." : "Eliminar"}
            </button>
          </div>
        </div>
      </section>

      {editando && (
        <ModalEditarOpcionRespuesta
          opcion={editando}
          onCancelar={() => setEditando(null)}
          onGuardada={() => {
            const nombreEditado = editando.nombre;
            setEditando(null);
            void ejecutarBusqueda(
              ultimoFiltro,
              `La escala "${nombreEditado}" se modificó correctamente.`,
            );
          }}
        />
      )}

      {confirmarBaja && (
        <DialogoMensaje
          tipo="advertencia"
          titulo="Confirmar eliminación"
          texto={`¿Está seguro de que desea eliminar la escala "${confirmarBaja.nombre}"?`}
          textoCancelar="Cancelar"
          textoAceptar="Eliminar"
          onCancelar={() => setConfirmarBaja(null)}
          onAceptar={() => void confirmarEliminacion()}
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
