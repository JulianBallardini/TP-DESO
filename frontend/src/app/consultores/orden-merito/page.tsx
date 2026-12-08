"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { DialogoMensaje, type TipoDialogo } from "@/components/ui/DialogoMensaje";
import {
  BOTON_CANCELAR,
  BOTON_NEUTRO,
  BOTON_PRINCIPAL,
  CAMPO,
  CELDA,
  CELDA_ENCABEZADO,
  TABLA,
} from "@/components/ui/estilos";
import { obtenerSesionUsuario } from "@/lib/session";
import {
  buscarPuestos,
  generarOrdenMerito,
  listarEvaluaciones,
  type FiltrosPuesto,
} from "@/services/reporteService";
import type { EstadoCuestionario } from "@/types/estadoCuestionario";
import type { EvaluacionDTO } from "@/types/evaluacion";
import type { CandidatoOrdenMeritoDTO } from "@/types/ordenMerito";
import type { PuestoDTO } from "@/types/puesto";

const FILTROS_VACIOS: FiltrosPuesto = { codigo: "", nombre: "", empresa: "" };

const ETIQUETA_ESTADO: Record<EstadoCuestionario, string> = {
  ACTIVO: "Activo",
  EN_PROCESO: "En Proceso",
  COMPLETO: "Completo",
  INCOMPLETO: "Incompleto",
  SIN_CONTESTAR: "Sin Contestar",
};

const ORDEN_ESTADOS_INCOMPLETOS: EstadoCuestionario[] = [
  "EN_PROCESO",
  "ACTIVO",
  "INCOMPLETO",
  "SIN_CONTESTAR",
];

function formatearFechaHora(valor: string | null): string {
  if (!valor) return "-";
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return valor;
  return fecha.toLocaleString("es-AR", {
    dateStyle: "short",
    timeStyle: "short",
  });
}

function obtenerFechaHoraActual(): string {
  const ahora = new Date();
  const dd = String(ahora.getDate()).padStart(2, "0");
  const mm = String(ahora.getMonth() + 1).padStart(2, "0");
  const yyyy = ahora.getFullYear();
  const hh = String(ahora.getHours()).padStart(2, "0");
  const min = String(ahora.getMinutes()).padStart(2, "0");
  return `${dd}/${mm}/${yyyy} ${hh}:${min}`;
}

function calcularPosiciones(candidatos: CandidatoOrdenMeritoDTO[]): number[] {
  const posiciones: number[] = [];
  for (let i = 0; i < candidatos.length; i++) {
    if (
      i > 0 &&
      candidatos[i].puntajeObtenido !== null &&
      candidatos[i].puntajeObtenido === candidatos[i - 1].puntajeObtenido
    ) {
      posiciones.push(posiciones[i - 1]);
    } else {
      posiciones.push(i + 1);
    }
  }
  return posiciones;
}

function TablaCompletos({
  titulo,
  candidatos,
  conPosicion,
}: {
  titulo: string;
  candidatos: CandidatoOrdenMeritoDTO[];
  conPosicion: boolean;
}) {
  const posiciones = calcularPosiciones(candidatos);
  const colSpanTotal = conPosicion ? 8 : 7;

  return (
    <div className="border-y border-slate-200">
      <div className="overflow-x-auto">
        <table className={TABLA}>
          <caption className="sr-only">{titulo}</caption>
          <thead>
            <tr>
              {conPosicion && (
                <th scope="col" className={`${CELDA_ENCABEZADO} w-14 text-center`}>
                  Pos.
                </th>
              )}
              <th scope="col" className={CELDA_ENCABEZADO}>
                Tipo de documento
              </th>
              <th scope="col" className={CELDA_ENCABEZADO}>
                N° Documento
              </th>
              <th scope="col" className={CELDA_ENCABEZADO}>
                Apellido
              </th>
              <th scope="col" className={CELDA_ENCABEZADO}>
                Nombre
              </th>
              <th scope="col" className={`${CELDA_ENCABEZADO} text-right`}>
                Puntaje obtenido
              </th>
              <th scope="col" className={CELDA_ENCABEZADO}>
                Fecha inicio
              </th>
              <th scope="col" className={CELDA_ENCABEZADO}>
                Fecha de fin
              </th>
              <th scope="col" className={`${CELDA_ENCABEZADO} text-center`}>
                Cantidad de accesos
              </th>
            </tr>
          </thead>
          <tbody>
            {candidatos.map((c, i) => (
              <tr
                key={`${c.tipoDocumento}-${c.nroDocumento}-${i}`}
                className="transition-colors hover:bg-slate-50/80"
              >
                {conPosicion && (
                  <td className={`${CELDA} text-center font-bold text-blue-600`}>
                    #{posiciones[i]}
                  </td>
                )}
                <td className={CELDA}>{c.tipoDocumento || "-"}</td>
                <td className={`${CELDA} font-mono text-xs`}>{c.nroDocumento || "-"}</td>
                <td className={`${CELDA} font-semibold text-slate-900`}>{c.apellido || "-"}</td>
                <td className={CELDA}>{c.nombre || "-"}</td>
                <td className={`${CELDA} text-right font-mono font-bold text-slate-900`}>
                  {c.puntajeObtenido !== null ? c.puntajeObtenido.toFixed(2) : "-"}
                </td>
                <td className={`${CELDA} text-xs`}>{formatearFechaHora(c.fechaInicio)}</td>
                <td className={`${CELDA} text-xs`}>{formatearFechaHora(c.fechaFin)}</td>
                <td className={`${CELDA} text-center`}>{c.cantidadAccesos ?? 0}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="bg-slate-50/90 font-semibold text-slate-700">
              <td
                colSpan={colSpanTotal}
                className="px-4 py-2.5 text-right text-xs uppercase tracking-wider"
              >
                Total
              </td>
              <td className="px-4 py-2.5 text-center font-mono text-xs font-bold">
                {candidatos.length}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}

export default function OrdenMeritoPage() {
  return (
    <AuthGuard rolRequerido="CONSULTOR">
      <OrdenMeritoContenido />
    </AuthGuard>
  );
}

function OrdenMeritoContenido() {
  const [etapa, setEtapa] = useState<"busqueda" | "listado">("busqueda");
  const [filtros, setFiltros] = useState<FiltrosPuesto>(FILTROS_VACIOS);
  const [puestos, setPuestos] = useState<PuestoDTO[] | null>(null);

  const [puestoModal, setPuestoModal] = useState<PuestoDTO | null>(null);
  const [evaluaciones, setEvaluaciones] = useState<EvaluacionDTO[]>([]);
  const [evaluacionesIds, setEvaluacionesIds] = useState<number[]>([]);

  const [puestoReporte, setPuestoReporte] = useState<PuestoDTO | null>(null);
  const [ordenMerito, setOrdenMerito] = useState<CandidatoOrdenMeritoDTO[] | null>(null);
  const [fechasEvaluacionReporte, setFechasEvaluacionReporte] = useState<string>("-");
  const [fechaEmisionReporte, setFechaEmisionReporte] = useState<string>("-");
  const [emitidoPor, setEmitidoPor] = useState<string>("Consultor");

  const [cargando, setCargando] = useState(false);
  const [imprimiendoModal, setImprimiendoModal] = useState(false);
  const [mensaje, setMensaje] = useState<{
    tipo: TipoDialogo;
    titulo?: string;
    texto: string;
  } | null>(null);

  const primerCheckboxRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const sesion = obtenerSesionUsuario();
    if (sesion?.rol === "CONSULTOR") {
      setEmitidoPor(`${sesion.usuario} (Consultor)`);
    }
  }, []);

  useEffect(() => {
    if (puestoModal) {
      primerCheckboxRef.current?.focus();
    }
  }, [puestoModal]);

  useEffect(() => {
    if (!puestoModal) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !cargando) setPuestoModal(null);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [puestoModal, cargando]);

  const buscar = async (e?: FormEvent<HTMLFormElement>) => {
    e?.preventDefault();
    if (cargando) return;
    setCargando(true);
    try {
      const lista = await buscarPuestos(filtros);
      setPuestos(lista);
      setPuestoModal(null);
      setEvaluaciones([]);
      setEvaluacionesIds([]);
    } catch (err) {
      setMensaje({
        tipo: "error",
        texto: err instanceof Error ? err.message : "Error al buscar puestos.",
      });
    } finally {
      setCargando(false);
    }
  };

  const limpiar = () => {
    setFiltros(FILTROS_VACIOS);
    setPuestos(null);
    setPuestoModal(null);
    setEvaluaciones([]);
    setEvaluacionesIds([]);
  };

  const pedirEvaluacionesParaPuesto = async (puesto: PuestoDTO) => {
    setCargando(true);
    try {
      const lista = await listarEvaluaciones(puesto.puestoId);
      if (lista.length === 0) {
        setMensaje({
          tipo: "advertencia",
          titulo: "Advertencia",
          texto: `El puesto ${puesto.nombre} no posee evaluaciones asociadas.`,
        });
        return;
      }
      setEvaluaciones(lista);
      setEvaluacionesIds(lista.map((ev) => ev.idEvaluacion));
      setPuestoModal(puesto);
    } catch (err) {
      setMensaje({
        tipo: "error",
        texto: err instanceof Error ? err.message : "Error al cargar evaluaciones.",
      });
    } finally {
      setCargando(false);
    }
  };

  const toggleEvaluacion = (id: number) => {
    setEvaluacionesIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const toggleTodas = () => {
    setEvaluacionesIds((prev) =>
      prev.length === evaluaciones.length ? [] : evaluaciones.map((ev) => ev.idEvaluacion),
    );
  };

  const emitirOrden = async () => {
    if (!puestoModal || evaluacionesIds.length === 0 || cargando) return;
    const todas = evaluacionesIds.length === evaluaciones.length;
    setCargando(true);
    try {
      const resultado = await generarOrdenMerito(
        puestoModal.puestoId,
        todas ? undefined : evaluacionesIds,
      );
      const fechasElegidas = evaluaciones
        .filter((ev) => evaluacionesIds.includes(ev.idEvaluacion))
        .map((ev) => `${ev.nombreEvaluacion} (${ev.fechaCreacion})`)
        .join(", ");

      setPuestoReporte(puestoModal);
      setFechasEvaluacionReporte(fechasElegidas || "-");
      setFechaEmisionReporte(obtenerFechaHoraActual());
      setOrdenMerito(resultado);
      setPuestoModal(null);
      setEtapa("listado");
    } catch (err) {
      setMensaje({
        tipo: "error",
        texto: err instanceof Error ? err.message : "Error al generar el orden de mérito.",
      });
    } finally {
      setCargando(false);
    }
  };

  const todasMarcadas =
    evaluaciones.length > 0 && evaluacionesIds.length === evaluaciones.length;

  const completos = (ordenMerito ?? []).filter((c) => c.estadoCuestionario === "COMPLETO");
  const enOrdenDeMerito = completos.filter((c) => c.cumplePonderacionMinima === true);
  const sinMinimos = completos.filter((c) => c.cumplePonderacionMinima !== true);
  const noCompletos = (ordenMerito ?? []).filter((c) => c.estadoCuestionario !== "COMPLETO");
  const gruposNoCompletos = ORDEN_ESTADOS_INCOMPLETOS.map((estado) => ({
    estado,
    candidatos: noCompletos.filter((c) => c.estadoCuestionario === estado),
  })).filter((g) => g.candidatos.length > 0);
  const sinCandidatos = (ordenMerito?.length ?? 0) === 0;

  return (
    <>
      {etapa === "busqueda" && (
        <section className="mx-auto max-w-5xl">
          <header className="mb-7 flex flex-wrap items-center justify-between gap-4 border-b-2 border-slate-900/80 pb-4">
            <div className="space-y-0.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
                Informes y Resultados
              </p>
              <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
                Buscar puesto para emitir orden de mérito
              </h1>
              <p className="text-xs text-slate-500">
                Complete uno o más criterios de búsqueda (Código, Puesto o Empresa) y presione Buscar.
              </p>
            </div>

            <Link href="/" className={BOTON_NEUTRO}>
              <span>&larr;</span>
              <span>Menú principal</span>
            </Link>
          </header>

          <div className="space-y-7">
            <form onSubmit={(e) => void buscar(e)} className="space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="filtro-codigo" className="block text-sm font-semibold text-slate-700">
                    Código
                  </label>
                  <input
                    id="filtro-codigo"
                    type="text"
                    autoComplete="off"
                    placeholder="Ingrese el código del puesto (ej: P001)"
                    value={filtros.codigo}
                    onChange={(e) =>
                      setFiltros({ ...filtros, codigo: e.target.value.toUpperCase() })
                    }
                    className={`${CAMPO} uppercase`}
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="filtro-nombre" className="block text-sm font-semibold text-slate-700">
                    Puesto
                  </label>
                  <input
                    id="filtro-nombre"
                    type="text"
                    maxLength={100}
                    autoComplete="off"
                    placeholder="Ingrese el nombre del puesto"
                    value={filtros.nombre}
                    onChange={(e) =>
                      setFiltros({ ...filtros, nombre: e.target.value.toUpperCase() })
                    }
                    className={`${CAMPO} uppercase`}
                  />
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="filtro-empresa" className="block text-sm font-semibold text-slate-700">
                    Empresa
                  </label>
                  <input
                    id="filtro-empresa"
                    type="text"
                    maxLength={100}
                    autoComplete="off"
                    placeholder="Ingrese el nombre de la empresa"
                    value={filtros.empresa}
                    onChange={(e) =>
                      setFiltros({ ...filtros, empresa: e.target.value.toUpperCase() })
                    }
                    className={`${CAMPO} uppercase`}
                  />
                </div>

                <div className="flex flex-wrap items-end justify-start gap-4 sm:justify-center">
                  <button
                    type="button"
                    onClick={limpiar}
                    disabled={cargando}
                    className={BOTON_CANCELAR}
                  >
                    Cancelar
                  </button>
                  <button type="submit" disabled={cargando} className={BOTON_PRINCIPAL}>
                    {cargando ? "Buscando…" : "Buscar"}
                  </button>
                </div>
              </div>
            </form>

            <section className="space-y-3" aria-label="Puestos encontrados">
              <div className="border-y border-slate-200">
                <div className="overflow-x-auto">
                  <table className={TABLA}>
                    <caption className="sr-only">Puestos encontrados</caption>
                    <thead>
                      <tr>
                        <th scope="col" className={CELDA_ENCABEZADO}>
                          Código
                        </th>
                        <th scope="col" className={CELDA_ENCABEZADO}>
                          Nombre del puesto
                        </th>
                        <th scope="col" className={CELDA_ENCABEZADO}>
                          Empresa
                        </th>
                        <th scope="col" className={`${CELDA_ENCABEZADO} text-center`}>
                          Candidatos
                        </th>
                        <th scope="col" className={`${CELDA_ENCABEZADO} text-center`}>
                          Evaluaciones completas
                        </th>
                        <th scope="col" className={`${CELDA_ENCABEZADO} text-center`}>
                          Acciones
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {puestos === null ? (
                        <tr>
                          <td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-500">
                            Complete los filtros deseados y presione <strong>Buscar</strong> para listar los puestos.
                          </td>
                        </tr>
                      ) : puestos.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-500">
                            No se encontraron puestos que coincidan con los criterios de búsqueda.
                          </td>
                        </tr>
                      ) : (
                        puestos.map((puesto) => (
                          <tr
                            key={puesto.puestoId}
                            className="transition-colors hover:bg-slate-50"
                          >
                            <td className={`${CELDA} font-mono text-xs text-slate-600`}>
                              {puesto.codigo}
                            </td>
                            <td className={`${CELDA} font-semibold text-slate-900`}>
                              {puesto.nombre}
                            </td>
                            <td className={CELDA}>{puesto.empresa}</td>
                            <td className={`${CELDA} text-center font-medium`}>
                              {puesto.cantidadCandidatos ?? 0}
                            </td>
                            <td className={`${CELDA} text-center font-medium`}>
                              {puesto.evaluacionesCompletas ?? 0}
                            </td>
                            <td className={`${CELDA} text-center`}>
                              <button
                                type="button"
                                disabled={cargando}
                                onClick={() => void pedirEvaluacionesParaPuesto(puesto)}
                                className="inline-flex items-center justify-center rounded-lg border border-emerald-200 bg-emerald-100 px-3.5 py-1.5 text-xs font-semibold text-emerald-900 transition-colors hover:bg-emerald-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 disabled:opacity-50"
                              >
                                Emitir orden
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          </div>
        </section>
      )}

      {/* Modal de selección de evaluaciones */}
      {etapa === "busqueda" && puestoModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs animate-dialogo-in"
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-emitir-titulo"
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            <header className="border-b border-slate-200 px-6 py-4">
              <h2 id="modal-emitir-titulo" className="text-base font-semibold text-slate-900">
                Emitir orden de mérito
              </h2>
            </header>

            <div className="space-y-5 p-6">
              <div className="flex flex-wrap items-center gap-x-6 gap-y-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
                <div>
                  <span className="font-bold text-slate-900">Puesto: </span>
                  <span className="text-slate-700">{puestoModal.nombre}</span>
                </div>
                <div>
                  <span className="font-bold text-slate-900">Empresa: </span>
                  <span className="text-slate-700">{puestoModal.empresa}</span>
                </div>
              </div>

              <p className="text-sm font-medium text-slate-700">
                Por favor, seleccione las evaluaciones a incluir en el informe:
              </p>

              <div className="max-h-64 space-y-2 overflow-y-auto rounded-xl border border-slate-200 p-4">
                <label className="flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 text-sm font-bold text-slate-900 transition-colors hover:bg-slate-100">
                  <input
                    ref={primerCheckboxRef}
                    type="checkbox"
                    checked={todasMarcadas}
                    onChange={toggleTodas}
                    className="h-4 w-4 cursor-pointer rounded accent-blue-600"
                  />
                  <span>TODAS</span>
                </label>

                <div className="my-1 border-t border-slate-100" />

                {evaluaciones.map((ev) => {
                  const marcada = evaluacionesIds.includes(ev.idEvaluacion);
                  return (
                    <label
                      key={ev.idEvaluacion}
                      className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-sm transition-colors ${
                        marcada
                          ? "bg-blue-50/80 font-medium text-slate-900"
                          : "text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          checked={marcada}
                          onChange={() => toggleEvaluacion(ev.idEvaluacion)}
                          className="h-4 w-4 cursor-pointer rounded accent-blue-600"
                        />
                        <span>
                          {ev.nombreEvaluacion} ({ev.fechaCreacion})
                        </span>
                      </span>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                        {ev.cantidadCandidatos} cand.
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            <footer className="flex items-center justify-center gap-6 border-t border-slate-200 bg-slate-50/70 px-6 py-4">
              <button
                type="button"
                onClick={() => setPuestoModal(null)}
                disabled={cargando}
                className={BOTON_CANCELAR}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => void emitirOrden()}
                disabled={evaluacionesIds.length === 0 || cargando}
                className={BOTON_PRINCIPAL}
              >
                {cargando ? "Generando…" : "Generar reporte"}
              </button>
            </footer>
          </div>
        </div>
      )}

      {/* Reporte: Orden de Mérito */}
      {etapa === "listado" && puestoReporte && ordenMerito && (
        <div className="mx-auto max-w-5xl space-y-6">
          <section className="space-y-6">
            <header className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-slate-900/80 pb-4">
              <div className="space-y-0.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
                  Informes y Resultados
                </p>
                <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
                  Reporte: Orden de Mérito
                </h1>
                <p className="text-xs text-slate-500">
                  Informe oficial de resultados de evaluación por puesto
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <div className="text-right text-xs text-slate-600">
                  <p>
                    <span className="font-semibold">Fecha de emisión:</span> {fechaEmisionReporte}
                  </p>
                  <p>
                    <span className="font-semibold">Emitido por:</span> {emitidoPor}
                  </p>
                </div>

                {!sinCandidatos && (
                  <button
                    type="button"
                    onClick={() => setImprimiendoModal(true)}
                    className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-100 px-4 py-2.5 text-xs font-semibold text-blue-900 transition-colors hover:bg-blue-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-300 print:hidden"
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
                        d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"
                      />
                    </svg>
                    <span>Imprimir</span>
                  </button>
                )}
              </div>
            </header>

            <div className="divide-y divide-slate-200 border-b border-slate-200 text-xs">
              <div className="px-2 py-2.5 text-slate-700">
                <span className="font-bold text-slate-900">Evaluaciones incluidas: </span>
                <span>{fechasEvaluacionReporte}</span>
              </div>
              <div className="flex flex-wrap items-center gap-x-8 gap-y-1 px-2 py-2.5 text-slate-700">
                <div>
                  <span className="font-bold text-slate-900">Puesto: </span>
                  <span>{puestoReporte.nombre}</span>
                </div>
                <div>
                  <span className="font-bold text-slate-900">Código: </span>
                  <span className="font-mono">{puestoReporte.codigo}</span>
                </div>
                <div>
                  <span className="font-bold text-slate-900">Empresa: </span>
                  <span>{puestoReporte.empresa}</span>
                </div>
              </div>
            </div>

            <div className="space-y-8">
              {sinCandidatos && (
                <p className="rounded-xl border border-slate-200 px-4 py-8 text-center text-sm text-slate-500">
                  El puesto no tiene candidatos evaluados en las evaluaciones seleccionadas.
                </p>
              )}

              {!sinCandidatos && (
                <section className="space-y-3" aria-labelledby="titulo-orden-merito">
                  <div>
                    <h2 id="titulo-orden-merito" className="text-sm font-bold text-slate-900">
                      Candidatos en Orden de Mérito.
                    </h2>
                    <p className="text-xs text-slate-500">
                      Candidatos con cuestionario completado que alcanzaron o superaron el puntaje mínimo requerido en cada competencia.
                    </p>
                  </div>
                  {enOrdenDeMerito.length > 0 ? (
                    <TablaCompletos
                      titulo="Candidatos en Orden de Mérito"
                      candidatos={enOrdenDeMerito}
                      conPosicion
                    />
                  ) : (
                    <p className="rounded-xl border border-slate-200 px-4 py-4 text-sm text-slate-500">
                      Ningún candidato completó el cuestionario alcanzando las ponderaciones mínimas del puesto.
                    </p>
                  )}
                </section>
              )}

              {!sinCandidatos && (
                <section className="space-y-3" aria-labelledby="titulo-sin-minimos">
                  <div>
                    <h2 id="titulo-sin-minimos" className="text-sm font-bold text-slate-900">
                      Candidatos que no alcanzaron el puntaje mínimo.
                    </h2>
                    <p className="text-xs text-slate-500">
                      Completaron el cuestionario pero no alcanzaron el mínimo requerido en al menos una competencia del puesto.
                    </p>
                  </div>
                  {sinMinimos.length > 0 ? (
                    <TablaCompletos
                      titulo="Candidatos que no alcanzaron el puntaje mínimo"
                      candidatos={sinMinimos}
                      conPosicion={false}
                    />
                  ) : (
                    <p className="rounded-xl border border-slate-200 px-4 py-4 text-sm text-slate-500">
                      No se registran candidatos con cuestionario completo por debajo del puntaje mínimo.
                    </p>
                  )}
                </section>
              )}

              {gruposNoCompletos.length > 0 && (
                <section className="space-y-4" aria-labelledby="titulo-no-completos">
                  <div>
                    <h2 id="titulo-no-completos" className="text-sm font-bold text-slate-900">
                      Otros candidatos (Agrupados por estado).
                    </h2>
                    <p className="text-xs text-slate-500">
                      Cuestionarios no completados; no se informa puntaje obtenido.
                    </p>
                  </div>

                  <div className="space-y-5 pl-2">
                    {gruposNoCompletos.map((grupo) => (
                      <div key={grupo.estado} className="space-y-2">
                        <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700">
                          Estado: {ETIQUETA_ESTADO[grupo.estado]}.
                        </h3>
                        <div className="border-y border-slate-200">
                          <div className="overflow-x-auto">
                            <table className={TABLA}>
                              <caption className="sr-only">
                                Cuestionarios en estado {ETIQUETA_ESTADO[grupo.estado]}
                              </caption>
                              <thead>
                                <tr>
                                  <th scope="col" className={CELDA_ENCABEZADO}>
                                    Tipo de documento
                                  </th>
                                  <th scope="col" className={CELDA_ENCABEZADO}>
                                    N° Documento
                                  </th>
                                  <th scope="col" className={CELDA_ENCABEZADO}>
                                    Apellido
                                  </th>
                                  <th scope="col" className={CELDA_ENCABEZADO}>
                                    Nombre
                                  </th>
                                  <th scope="col" className={CELDA_ENCABEZADO}>
                                    Fecha inicio
                                  </th>
                                  <th scope="col" className={CELDA_ENCABEZADO}>
                                    Último ingreso
                                  </th>
                                  <th scope="col" className={`${CELDA_ENCABEZADO} text-center`}>
                                    Cantidad de accesos
                                  </th>
                                </tr>
                              </thead>
                              <tbody>
                                {grupo.candidatos.map((c, idx) => (
                                  <tr
                                    key={`${c.tipoDocumento}-${c.nroDocumento}-${idx}`}
                                    className="transition-colors hover:bg-slate-50/80"
                                  >
                                    <td className={CELDA}>{c.tipoDocumento || "-"}</td>
                                    <td className={`${CELDA} font-mono text-xs`}>
                                      {c.nroDocumento || "-"}
                                    </td>
                                    <td className={`${CELDA} font-semibold text-slate-900`}>
                                      {c.apellido || "-"}
                                    </td>
                                    <td className={CELDA}>{c.nombre || "-"}</td>
                                    <td className={`${CELDA} text-xs`}>
                                      {formatearFechaHora(c.fechaInicio)}
                                    </td>
                                    <td className={`${CELDA} text-xs`}>
                                      {formatearFechaHora(c.fechaHoraUltimoIngreso)}
                                    </td>
                                    <td className={`${CELDA} text-center`}>
                                      {c.cantidadAccesos ?? 0}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                              <tfoot>
                                <tr className="bg-slate-50/90 font-semibold text-slate-700">
                                  <td
                                    colSpan={6}
                                    className="px-4 py-2.5 text-right text-xs uppercase tracking-wider"
                                  >
                                    Total
                                  </td>
                                  <td className="px-4 py-2.5 text-center font-mono text-xs font-bold">
                                    {grupo.candidatos.length}
                                  </td>
                                </tr>
                              </tfoot>
                            </table>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>

            <footer className="flex justify-end gap-3 border-t border-slate-200 pt-4 print:hidden">
              <button
                type="button"
                onClick={() => setEtapa("busqueda")}
                className={BOTON_NEUTRO}
              >
                &larr; Volver a la búsqueda de puestos
              </button>
            </footer>
          </section>
        </div>
      )}

      {imprimiendoModal && (
        <DialogoMensaje
          tipo="info"
          titulo="Impresión en curso"
          texto="Enviando listado a la impresora... Por favor aguarde."
          onAceptar={() => {
            setImprimiendoModal(false);
            window.setTimeout(() => window.print(), 100);
          }}
        />
      )}

      {mensaje && (
        <DialogoMensaje
          tipo={mensaje.tipo}
          titulo={mensaje.titulo}
          texto={mensaje.texto}
          onAceptar={() => setMensaje(null)}
        />
      )}
    </>
  );
}
