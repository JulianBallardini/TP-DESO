"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { DialogoMensaje } from "@/components/ui/DialogoMensaje";
import {
  BOTON_BUSCAR,
  BOTON_CANCELAR,
  BOTON_NEUTRO,
  BOTON_PRINCIPAL,
  CAMPO,
  campoConError,
} from "@/components/ui/estilos";
import { ApiError } from "@/lib/apiClient";
import {
  buscarCandidatos,
  confirmarEvaluacion,
  exportarClavesExcel,
  prepararEvaluacion,
  validarCandidatos,
  validarPuesto,
} from "@/services/evaluacionService";
import type { CandidatoGestionDTO, VistaPrevia } from "@/services/evaluacionService";
import { buscarPuestos } from "@/services/reporteService";
import type { PuestoDTO } from "@/types/puesto";

const PASOS_INDICADOR = [
  { n: 0 as const, label: "1. Selección de Candidatos" },
  { n: 1 as const, label: "2. Empresa y Puesto" },
  { n: 2 as const, label: "3. Claves de Ingreso" },
];

function alternar(marcados: number[], nro: number) {
  return marcados.includes(nro) ? marcados.filter((id) => id !== nro) : [...marcados, nro];
}

export default function EvaluarCandidatosPage() {
  return (
    <AuthGuard rolRequerido="CONSULTOR">
      <EvaluarCandidatosContenido />
    </AuthGuard>
  );
}

function EvaluarCandidatosContenido() {
  const router = useRouter();
  const [paso, setPaso] = useState<0 | 1 | 2>(0);
  const [resultados, setResultados] = useState<CandidatoGestionDTO[] | null>(null);
  const [seleccionados, setSeleccionados] = useState<CandidatoGestionDTO[]>([]);
  const [marcadosBusqueda, setMarcadosBusqueda] = useState<number[]>([]);
  const [marcadosSeleccion, setMarcadosSeleccion] = useState<number[]>([]);

  const [puestos, setPuestos] = useState<PuestoDTO[] | null>(null);
  const [puestoId, setPuestoId] = useState<number | null>(null);
  const [vistaPrevia, setVistaPrevia] = useState<VistaPrevia | null>(null);

  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorSeleccionBusqueda, setErrorSeleccionBusqueda] = useState<string | null>(null);
  const [errorCandidatosActivos, setErrorCandidatosActivos] = useState<string | null>(null);
  const [errorSeleccionPuesto, setErrorSeleccionPuesto] = useState<string | null>(null);
  const [puestoInvalido, setPuestoInvalido] = useState<string | null>(null);

  const [idEvaluacion, setIdEvaluacion] = useState<number | null>(null);
  const [modalExitoAbierto, setModalExitoAbierto] = useState(false);
  const [archivoExcel, setArchivoExcel] = useState<
    Awaited<ReturnType<typeof exportarClavesExcel>> | null
  >(null);
  const [mensajeExportacion, setMensajeExportacion] = useState<string | null>(null);

  const finalizado = idEvaluacion !== null;
  const puesto = puestos?.find((item) => item.puestoId === puestoId) ?? null;

  async function ejecutar(accion: () => Promise<void>) {
    setOcupado(true);
    setError(null);
    try {
      await accion();
    } catch (causa) {
      setError(causa instanceof Error ? causa.message : "No se pudo completar la operación.");
    } finally {
      setOcupado(false);
    }
  }

  function buscar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErrorSeleccionBusqueda(null);
    const datos = new FormData(evento.currentTarget);
    const filtros = new URLSearchParams();
    for (const [nombre, valor] of datos) {
      const limpio = String(valor).trim();
      if (limpio) filtros.set(nombre, limpio);
    }
    if ([...filtros.keys()].length === 0) {
      setError("Debe ingresar al menos un criterio de búsqueda (Apellido, Nombre o Nro. Candidato).");
      return;
    }
    void ejecutar(async () => {
      setResultados(await buscarCandidatos(filtros));
      setMarcadosBusqueda([]);
    });
  }

  function agregar() {
    setErrorSeleccionBusqueda(null);
    setErrorCandidatosActivos(null);
    if (marcadosBusqueda.length === 0) {
      setErrorSeleccionBusqueda("(*) Se debe seleccionar uno o más candidatos para continuar.");
      return;
    }
    const nuevos = (resultados ?? []).filter(
      (item) =>
        marcadosBusqueda.includes(item.nroCandidato) &&
        !seleccionados.some((ya) => ya.nroCandidato === item.nroCandidato),
    );
    setSeleccionados([...seleccionados, ...nuevos]);
    setMarcadosBusqueda([]);
  }

  function quitar() {
    setErrorCandidatosActivos(null);
    if (marcadosSeleccion.length === 0) return;
    setSeleccionados(
      seleccionados.filter((item) => !marcadosSeleccion.includes(item.nroCandidato)),
    );
    setMarcadosSeleccion([]);
  }

  function avanzarAPuesto() {
    setErrorSeleccionBusqueda(null);
    setErrorCandidatosActivos(null);
    if (seleccionados.length === 0) {
      setErrorSeleccionBusqueda("(*) Se debe seleccionar uno o más candidatos para continuar.");
      return;
    }
    void ejecutar(async () => {
      const bloqueados = await validarCandidatos(seleccionados);
      if (bloqueados.length > 0) {
        const nombres = bloqueados.map((item) => `${item.apellido}, ${item.nombre}`).join("; ");
        setErrorCandidatosActivos(
          `(*) Estos candidatos ya tienen un cuestionario activo o en proceso: ${nombres}`,
        );
        return;
      }
      setErrorSeleccionPuesto(null);
      setPuestoInvalido(null);
      setPaso(1);
    });
  }

  function buscarPuestosParaEvaluar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErrorSeleccionPuesto(null);
    setPuestoInvalido(null);
    const datos = new FormData(evento.currentTarget);
    const nombre = String(datos.get("nombrePuesto") ?? "").trim();
    const empresa = String(datos.get("empresa") ?? "").trim();
    if (!nombre && !empresa) {
      setError("Ingresá el nombre del puesto o de la empresa para buscar.");
      return;
    }
    void ejecutar(async () => {
      setPuestos(await buscarPuestos({ codigo: "", nombre, empresa }));
      setPuestoId(null);
    });
  }

  function elegirPuesto(valor: string) {
    setErrorSeleccionPuesto(null);
    setPuestoInvalido(null);
    setPuestoId(valor ? Number(valor) : null);
    if (!valor) return;

    void ejecutar(async () => {
      try {
        await validarPuesto(Number(valor));
      } catch (causa) {
        if (causa instanceof ApiError && causa.status === 400) {
          setPuestoInvalido(causa.message);
          return;
        }
        setPuestoId(null);
        throw causa;
      }
    });
  }

  function revisarClaves() {
    setErrorSeleccionPuesto(null);
    if (!puesto) {
      setErrorSeleccionPuesto("(*) Se debe seleccionar un puesto de trabajo.");
      return;
    }
    void ejecutar(async () => {
      setVistaPrevia(await prepararEvaluacion(puesto.puestoId, seleccionados));
      setPaso(2);
    });
  }

  function finalizar() {
    if (!puesto || !vistaPrevia) return;
    void ejecutar(async () => {
      try {
        const confirmacion = await confirmarEvaluacion(puesto.puestoId, vistaPrevia.id);
        setIdEvaluacion(confirmacion.idEvaluacion);
        setModalExitoAbierto(true);
      } catch (causa) {
        setVistaPrevia(null);
        setPaso(1);
        throw causa;
      }
    });
  }

  function exportarExcel() {
    if (idEvaluacion === null) return;
    const navegador = window as Window & {
      showSaveFilePicker?: (opciones: { suggestedName: string }) => Promise<FileSystemFileHandle>;
    };
    setMensajeExportacion(null);

    void ejecutar(async () => {
      if (navegador.showSaveFilePicker && archivoExcel) {
        let destino: FileSystemFileHandle;
        try {
          destino = await navegador.showSaveFilePicker({ suggestedName: archivoExcel.nombre });
        } catch (causa) {
          if (causa instanceof DOMException && causa.name === "AbortError") {
            setArchivoExcel(null);
            return;
          }
          throw causa;
        }
        const salida = await destino.createWritable();
        await salida.write(archivoExcel.archivo);
        await salida.close();
        setArchivoExcel(null);
        setMensajeExportacion("Archivo Excel guardado correctamente.");
        return;
      }

      const excel = await exportarClavesExcel(idEvaluacion);
      if (navegador.showSaveFilePicker) {
        setArchivoExcel(excel);
        return;
      }

      const url = URL.createObjectURL(excel.archivo);
      const enlace = document.createElement("a");
      enlace.href = url;
      enlace.download = excel.nombre;
      enlace.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMensajeExportacion("Descarga de Excel iniciada.");
    });
  }

  const salir = () => router.push("/");

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Encabezado y barra de progreso del flujo */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b-2 border-slate-900/80 pb-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
            Asignación de Evaluaciones
          </p>
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
            Evaluar Candidatos
          </h1>
        </div>

        <ol
          className="flex flex-wrap items-center gap-2 text-xs font-semibold"
          aria-label="Pasos de la evaluación"
        >
          {PASOS_INDICADOR.map((item, idx) => {
            const activo = paso === item.n;
            const completado = paso > item.n || (item.n === 2 && finalizado);
            return (
              <li
                key={item.n}
                aria-current={activo ? "step" : undefined}
                className="flex items-center gap-2"
              >
                <span
                  className={`rounded-xl border px-3 py-1.5 transition-colors ${
                    activo
                      ? "border-blue-200 bg-blue-100 text-blue-900"
                      : completado
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                        : "border-slate-200 bg-slate-100 text-slate-500"
                  }`}
                >
                  {item.label}
                </span>
                {idx < PASOS_INDICADOR.length - 1 && (
                  <span className="text-slate-300">&rarr;</span>
                )}
              </li>
            );
          })}
        </ol>

        <Link href="/" className={BOTON_NEUTRO}>
          <span>&larr;</span>
          <span>Menú principal</span>
        </Link>
      </div>

      <fieldset disabled={ocupado} aria-busy={ocupado} className="space-y-8">
        {/* PASO 1: Búsqueda de Candidatos + Candidatos a Evaluar */}
        {paso === 0 && (
          <div className="space-y-8">
            <section>
              <header className="mb-6 flex items-center gap-3 border-b border-slate-200 pb-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Búsqueda de Candidatos</h2>
                  <p className="text-xs text-slate-500">
                    Filtre por apellido, nombre o número de candidato y marque los que desea agregar.
                  </p>
                </div>
              </header>

              <div className="space-y-5">
                <form onSubmit={buscar} className="space-y-2.5">
                  <span className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                    Filtros:
                  </span>
                  <div className="grid gap-3 sm:grid-cols-4">
                    <input
                      name="apellido"
                      type="text"
                      maxLength={100}
                      onInput={(e) => {
                        e.currentTarget.value = e.currentTarget.value.toUpperCase();
                      }}
                      placeholder="Apellido"
                      aria-label="Apellido"
                      className={`${CAMPO} uppercase`}
                    />

                    <input
                      name="nombre"
                      type="text"
                      maxLength={100}
                      onInput={(e) => {
                        e.currentTarget.value = e.currentTarget.value.toUpperCase();
                      }}
                      placeholder="Nombre"
                      aria-label="Nombre"
                      className={`${CAMPO} uppercase`}
                    />

                    <input
                      name="nroCandidato"
                      type="number"
                      min="1"
                      max="2147483647"
                      placeholder="Nro. Candidato"
                      aria-label="Nro. Candidato"
                      className={CAMPO}
                    />

                    <button type="submit" disabled={ocupado} className={BOTON_BUSCAR}>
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
                      <span>{ocupado ? "Buscando..." : "Buscar"}</span>
                    </button>
                  </div>
                </form>

                <div>
                  <div
                    className={`border-y transition-colors ${
                      errorSeleccionBusqueda
                        ? "border-red-500 ring-2 ring-red-500/15"
                        : "border-slate-200"
                    }`}
                  >
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse text-left text-sm">
                        <thead>
                          <tr
                            className={`border-b text-xs font-bold uppercase tracking-wider ${
                              errorSeleccionBusqueda
                                ? "border-red-300 bg-red-50/70 text-red-900"
                                : "border-slate-200 bg-slate-100/90 text-slate-600"
                            }`}
                          >
                            <th className="px-4 py-3">Apellido</th>
                            <th className="px-4 py-3">Nombre</th>
                            <th className="px-4 py-3">Nro. Candidato</th>
                            <th className="px-4 py-3">Documento</th>
                            <th className="w-16 px-4 py-3 text-center">
                              <span className="sr-only">Seleccionar</span>
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {resultados === null ? (
                            <tr>
                              <td colSpan={5} className="px-4 py-8 text-center text-sm text-slate-500">
                                Ingrese al menos un filtro y presione <strong>Buscar</strong>.
                              </td>
                            </tr>
                          ) : resultados.length === 0 ? (
                            <tr>
                              <td colSpan={5} className="px-4 py-8 text-center text-sm text-slate-500">
                                No se encontraron candidatos para los filtros ingresados.
                              </td>
                            </tr>
                          ) : (
                            resultados.map((c) => {
                              const marcado = marcadosBusqueda.includes(c.nroCandidato);
                              const yaAgregado = seleccionados.some(
                                (ya) => ya.nroCandidato === c.nroCandidato,
                              );
                              return (
                                <tr
                                  key={c.nroCandidato}
                                  onClick={() => {
                                    if (!yaAgregado) {
                                      setErrorSeleccionBusqueda(null);
                                      setMarcadosBusqueda(
                                        alternar(marcadosBusqueda, c.nroCandidato),
                                      );
                                    }
                                  }}
                                  className={`cursor-pointer transition-colors ${
                                    yaAgregado
                                      ? "bg-slate-50 opacity-50"
                                      : marcado
                                        ? "bg-blue-50/90"
                                        : "hover:bg-slate-50"
                                  }`}
                                >
                                  <td className="px-4 py-3 font-semibold text-slate-900">
                                    {c.apellido}
                                  </td>
                                  <td className="px-4 py-3 text-slate-700">{c.nombre}</td>
                                  <td className="px-4 py-3 font-mono text-xs text-slate-600">
                                    {c.nroCandidato}
                                  </td>
                                  <td className="px-4 py-3 font-mono text-xs text-slate-600">
                                    {c.tipoDocumento} {c.nroDocumento}
                                  </td>
                                  <td className="px-4 py-3 text-center">
                                    <input
                                      type="checkbox"
                                      checked={marcado || yaAgregado}
                                      disabled={yaAgregado}
                                      onChange={() => {
                                        setErrorSeleccionBusqueda(null);
                                        setMarcadosBusqueda(
                                          alternar(marcadosBusqueda, c.nroCandidato),
                                        );
                                      }}
                                      onClick={(e) => e.stopPropagation()}
                                      aria-label={`Seleccionar a ${c.apellido}, ${c.nombre}`}
                                      className="h-4 w-4 cursor-pointer rounded accent-blue-600"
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

                  {errorSeleccionBusqueda && (
                    <p className="mt-2 text-xs font-semibold text-red-600">
                      {errorSeleccionBusqueda}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-center gap-6 pt-2">
                  <button type="button" onClick={salir} className={BOTON_CANCELAR}>
                    Cancelar
                  </button>
                  <button type="button" onClick={agregar} className={BOTON_PRINCIPAL}>
                    Agregar
                  </button>
                </div>
              </div>
            </section>

            {/* Ventana 2: Candidatos a Evaluar */}
            <section>
              <header className="mb-6 flex items-center justify-between border-b border-slate-200 pb-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Candidatos a Evaluar</h2>
                  <p className="text-xs text-slate-500">
                    Lista de candidatos seleccionados para la evaluación ({seleccionados.length}).
                  </p>
                </div>
              </header>

              <div className="space-y-4">
                <div>
                  <div
                    className={`border-y transition-colors ${
                      errorCandidatosActivos
                        ? "border-red-500 ring-2 ring-red-500/15"
                        : "border-slate-200"
                    }`}
                  >
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse text-left text-sm">
                        <thead>
                          <tr className="border-b border-slate-200 text-xs font-semibold text-slate-600">
                            <th className="px-4 py-3">Apellido</th>
                            <th className="px-4 py-3">Nombre</th>
                            <th className="px-4 py-3">Nro. Candidato</th>
                            <th className="px-4 py-3">Documento</th>
                            <th className="w-16 px-4 py-3 text-center">
                              <span className="sr-only">Quitar</span>
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {seleccionados.length === 0 ? (
                            <tr>
                              <td colSpan={5} className="px-4 py-8 text-center text-sm text-slate-500">
                                Aún no ha agregado candidatos. Seleccione candidatos en la tabla superior y presione <strong>Agregar</strong>.
                              </td>
                            </tr>
                          ) : (
                            seleccionados.map((c) => {
                              const marcado = marcadosSeleccion.includes(c.nroCandidato);
                              return (
                                <tr
                                  key={c.nroCandidato}
                                  onClick={() => {
                                    setErrorCandidatosActivos(null);
                                    setMarcadosSeleccion(
                                      alternar(marcadosSeleccion, c.nroCandidato),
                                    );
                                  }}
                                  className={`cursor-pointer transition-colors ${
                                    marcado ? "bg-amber-50/80" : "hover:bg-slate-50"
                                  }`}
                                >
                                  <td className="px-4 py-3 font-semibold text-slate-900">
                                    {c.apellido}
                                  </td>
                                  <td className="px-4 py-3 text-slate-700">{c.nombre}</td>
                                  <td className="px-4 py-3 font-mono text-xs text-slate-600">
                                    {c.nroCandidato}
                                  </td>
                                  <td className="px-4 py-3 font-mono text-xs text-slate-600">
                                    {c.tipoDocumento} {c.nroDocumento}
                                  </td>
                                  <td className="px-4 py-3 text-center">
                                    <input
                                      type="checkbox"
                                      checked={marcado}
                                      onChange={() => {
                                        setErrorCandidatosActivos(null);
                                        setMarcadosSeleccion(
                                          alternar(marcadosSeleccion, c.nroCandidato),
                                        );
                                      }}
                                      onClick={(e) => e.stopPropagation()}
                                      aria-label={`Marcar para quitar a ${c.apellido}, ${c.nombre}`}
                                      className="h-4 w-4 cursor-pointer rounded accent-red-600"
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

                  <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
                    <div className="flex-1">
                      {errorCandidatosActivos && (
                        <p className="text-xs font-semibold text-red-600">
                          {errorCandidatosActivos}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={marcadosSeleccion.length === 0}
                      onClick={quitar}
                      className={BOTON_NEUTRO}
                    >
                      Quitar
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-center gap-6 border-t border-slate-100 pt-4">
                  <button type="button" onClick={salir} className={BOTON_CANCELAR}>
                    Cancelar
                  </button>
                  <button
                    type="button"
                    disabled={ocupado}
                    onClick={avanzarAPuesto}
                    className={BOTON_PRINCIPAL}
                  >
                    {ocupado ? "Validando..." : "Siguiente"}
                  </button>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* PASO 2: Empresa y Puesto */}
        {paso === 1 && (
          <section>
            <header className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">Evaluación de Candidatos</h2>
                <p className="text-xs text-slate-500">
                  Busque y seleccione el puesto de trabajo para visualizar las competencias requeridas.
                </p>
              </div>
              <button type="button" onClick={() => setPaso(0)} className={BOTON_NEUTRO}>
                &larr; Volver a candidatos
              </button>
            </header>

            <div className="space-y-6">
              <form onSubmit={buscarPuestosParaEvaluar} className="space-y-2.5">
                <span className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Buscar puesto y empresa:
                </span>
                <div className="grid gap-3 sm:grid-cols-3">
                  <input
                    name="nombrePuesto"
                    type="text"
                    onInput={(e) => {
                      e.currentTarget.value = e.currentTarget.value.toUpperCase();
                    }}
                    placeholder="Nombre del puesto"
                    aria-label="Nombre del puesto"
                    className={`${CAMPO} uppercase`}
                  />
                  <input
                    name="empresa"
                    type="text"
                    onInput={(e) => {
                      e.currentTarget.value = e.currentTarget.value.toUpperCase();
                    }}
                    placeholder="Empresa"
                    aria-label="Empresa"
                    className={`${CAMPO} uppercase`}
                  />
                  <button type="submit" disabled={ocupado} className={BOTON_BUSCAR}>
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
                    <span>{ocupado ? "Buscando..." : "Buscar puestos"}</span>
                  </button>
                </div>
              </form>

              {puestos && puestos.length > 0 && (
                <div className="mx-auto max-w-2xl space-y-1.5">
                  <label
                    htmlFor="select-puesto"
                    className="block text-xs font-semibold text-slate-600"
                  >
                    Puesto y empresa
                  </label>
                  <select
                    id="select-puesto"
                    className={campoConError(Boolean(errorSeleccionPuesto && !puestoId))}
                    value={puestoId ?? ""}
                    onChange={(evento) => elegirPuesto(evento.target.value)}
                  >
                    <option value="">Seleccionar puesto</option>
                    {puestos.map((item) => (
                      <option key={item.puestoId} value={item.puestoId}>
                        {item.nombre} · {item.empresa} ({item.codigo})
                      </option>
                    ))}
                  </select>
                  {errorSeleccionPuesto && (
                    <p className="text-xs font-semibold text-red-600">{errorSeleccionPuesto}</p>
                  )}
                </div>
              )}

              {puestos && puestos.length === 0 && (
                <p className="rounded-xl border border-slate-200 px-4 py-6 text-center text-sm text-slate-500">
                  No se encontraron puestos para los criterios ingresados.
                </p>
              )}

              {!puestos && errorSeleccionPuesto && (
                <p className="text-xs font-semibold text-red-600">{errorSeleccionPuesto}</p>
              )}

              {puesto && (
                <div className="space-y-2.5">
                  <h3 className="text-sm font-bold text-slate-900">
                    Competencias asociadas a la función:
                  </h3>

                  <div
                    className={`border-y transition-colors ${
                      puestoInvalido ? "border-red-500 ring-2 ring-red-500/15" : "border-slate-200"
                    }`}
                  >
                    <table className="w-full border-collapse text-left text-sm">
                      <thead>
                        <tr
                          className={`border-b text-xs font-bold uppercase tracking-wider ${
                            puestoInvalido
                              ? "border-red-300 bg-red-50/70 text-red-900"
                              : "border-slate-200 bg-slate-100/90 text-slate-600"
                          }`}
                        >
                          <th className="px-4 py-3">Competencia</th>
                          <th className="w-48 px-4 py-3">Ponderación requerida</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {puesto.caracteristicas.length === 0 ? (
                          <tr>
                            <td colSpan={2} className="px-4 py-6 text-center text-sm text-slate-500">
                              Este puesto no posee competencias configuradas.
                            </td>
                          </tr>
                        ) : (
                          puesto.caracteristicas.map((item) => (
                            <tr key={item.codigoCompetencia}>
                              <td className="px-4 py-3 font-medium text-slate-900">
                                {item.nombreCompetencia}
                              </td>
                              <td className="px-4 py-3 font-mono font-semibold text-slate-700">
                                {item.ponderacionMinima}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>

                  {puestoInvalido && (
                    <p className="text-xs font-semibold text-red-600">{puestoInvalido}</p>
                  )}
                </div>
              )}

              {/* Candidatos seleccionados siempre visibles */}
              <div className="space-y-2.5">
                <h3 className="text-sm font-bold text-slate-900">Candidatos Seleccionados:</h3>
                <div className="border-y border-slate-200">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs font-semibold text-slate-600">
                        <th className="px-4 py-3">Apellido</th>
                        <th className="px-4 py-3">Nombre</th>
                        <th className="px-4 py-3">Nro. Candidato</th>
                        <th className="px-4 py-3">Documento</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {seleccionados.map((c) => (
                        <tr key={c.nroCandidato}>
                          <td className="px-4 py-3 font-semibold text-slate-900">{c.apellido}</td>
                          <td className="px-4 py-3 text-slate-700">{c.nombre}</td>
                          <td className="px-4 py-3 font-mono text-xs text-slate-600">
                            {c.nroCandidato}
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-slate-600">
                            {c.tipoDocumento} {c.nroDocumento}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {puestoInvalido ? (
                <div className="flex justify-center border-t border-slate-100 pt-4">
                  <button type="button" onClick={salir} className={BOTON_PRINCIPAL}>
                    Aceptar
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-center gap-6 border-t border-slate-100 pt-4">
                  <button type="button" onClick={salir} className={BOTON_CANCELAR}>
                    Cancelar
                  </button>
                  <button
                    type="button"
                    disabled={ocupado}
                    onClick={revisarClaves}
                    className={BOTON_PRINCIPAL}
                  >
                    {ocupado ? "Generando claves..." : "Siguiente"}
                  </button>
                </div>
              )}
            </div>
          </section>
        )}

        {/* PASO 3: Revisar Claves */}
        {paso === 2 && vistaPrevia && (
          <section>
            <header className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {finalizado ? "Evaluación Generada" : "Evaluación de Candidatos"}
                </h2>
                {puesto && (
                  <p className="text-xs text-slate-500">
                    Puesto: <strong>{puesto.nombre}</strong> · Empresa:{" "}
                    <strong>{puesto.empresa}</strong>
                  </p>
                )}
              </div>
              {!finalizado && (
                <button
                  type="button"
                  onClick={() => {
                    setVistaPrevia(null);
                    setPaso(1);
                  }}
                  className={BOTON_NEUTRO}
                >
                  &larr; Anterior
                </button>
              )}
            </header>

            <div className="space-y-6">
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-slate-900">Candidatos a Evaluar:</h3>

                <div className="border-y border-slate-200">
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 text-xs font-semibold text-slate-600">
                          <th className="px-4 py-3">Nro. Candidato</th>
                          <th className="px-4 py-3">Apellido</th>
                          <th className="px-4 py-3">Nombre</th>
                          <th className="px-4 py-3">Tipo de Documento</th>
                          <th className="px-4 py-3">Nro. de Documento</th>
                          <th className="px-4 py-3">Clave de ingreso</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {vistaPrevia.candidatos.map(({ candidato, clave }) => (
                          <tr key={candidato.nroCandidato} className="hover:bg-slate-50/70">
                            <td className="px-4 py-3 font-mono text-xs text-slate-600">
                              {candidato.nroCandidato}
                            </td>
                            <td className="px-4 py-3 font-semibold text-slate-900">
                              {candidato.apellido}
                            </td>
                            <td className="px-4 py-3 text-slate-700">{candidato.nombre}</td>
                            <td className="px-4 py-3 text-slate-600">{candidato.tipoDocumento}</td>
                            <td className="px-4 py-3 font-mono text-xs text-slate-700">
                              {candidato.nroDocumento}
                            </td>
                            <td className="px-4 py-3">
                              <span className="inline-flex items-center rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-mono text-xs font-bold tracking-wider text-emerald-800">
                                {clave}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {finalizado && (
                <div
                  role="status"
                  className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900"
                >
                  {mensajeExportacion ??
                    (archivoExcel
                      ? "Presione «Guardar como» para elegir dónde guardar el archivo Excel."
                      : "Evaluación registrada correctamente. Puede exportar la lista de candidatos y sus claves a Excel.")}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-center gap-6 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={salir}
                  className={finalizado ? BOTON_NEUTRO : BOTON_CANCELAR}
                >
                  {finalizado ? "Volver al inicio" : "Cancelar"}
                </button>
                {!finalizado ? (
                  <button
                    type="button"
                    disabled={ocupado}
                    onClick={finalizar}
                    className={BOTON_PRINCIPAL}
                  >
                    {ocupado ? "Guardando..." : "Finalizar"}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={ocupado}
                    onClick={exportarExcel}
                    className={BOTON_PRINCIPAL}
                  >
                    {archivoExcel ? "Guardar como" : "Exportar Excel"}
                  </button>
                )}
              </div>
            </div>
          </section>
        )}
      </fieldset>

      {modalExitoAbierto && (
        <DialogoMensaje
          tipo="exito"
          titulo="Aceptado"
          texto="Información guardada exitosamente. ¿Desea exportar la lista de claves a Excel?"
          textoCancelar="Más tarde"
          textoAceptar="Exportar"
          onCancelar={() => setModalExitoAbierto(false)}
          onAceptar={() => {
            setModalExitoAbierto(false);
            exportarExcel();
          }}
        />
      )}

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
