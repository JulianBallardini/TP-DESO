"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { DialogoMensaje } from "@/components/ui/DialogoMensaje";
import ModalGenerarPreguntaIA from "@/features/preguntas/ModalGenerarPreguntaIA";
import {
  BOTON_CANCELAR,
  BOTON_NEUTRO,
  BOTON_PRINCIPAL,
  campoConError,
} from "@/components/ui/estilos";
import { LIMITES_PREGUNTA } from "@/constants/preguntas";
import { ApiError } from "@/lib/apiClient";
import {
  listarCompetenciasCatalogo,
  listarFactoresDeCompetencia,
  listarOpcionesRespuesta,
} from "@/services/catalogoService";
import { crearPregunta, PreguntaDuplicadaError } from "@/services/preguntaService";
import type { CompetenciaDTO } from "@/types/competencia";
import type { FactorDTO } from "@/types/factor";
import type { OpcionRespuestaDTO } from "@/types/opcionRespuesta";
import type { PreguntaDTO } from "@/types/pregunta";

interface ErroresForm {
  competencia?: string;
  factor?: string;
  nombre?: string;
  descripcion?: string;
  enunciado?: string;
  opcion?: string;
  ponderaciones?: string;
}

function Etiqueta({ texto, requerido }: { texto: string; requerido?: boolean }) {
  return (
    <label className="mb-1.5 block text-sm font-semibold text-slate-700">
      {texto} {requerido && <span className="text-red-500">(*)</span>}
    </label>
  );
}

function MensajeError({ texto }: { texto?: string }) {
  return texto ? <p className="mt-1.5 text-xs font-medium text-red-600">{texto}</p> : null;
}

export default function AltaPreguntaPage() {
  return (
    <AuthGuard rolRequerido="CONSULTOR">
      <AltaPreguntaContenido />
    </AuthGuard>
  );
}

function AltaPreguntaContenido() {
  const router = useRouter();

  const [competencias, setCompetencias] = useState<CompetenciaDTO[]>([]);
  const [factores, setFactores] = useState<FactorDTO[]>([]);
  const [opcionesRespuesta, setOpcionesRespuesta] = useState<OpcionRespuestaDTO[]>([]);

  const [codigoCompetencia, setCodigoCompetencia] = useState("");
  const [codigoFactor, setCodigoFactor] = useState("");
  const [nombre, setNombre] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [textoPregunta, setTextoPregunta] = useState("");
  const [idOpcionRespuesta, setIdOpcionRespuesta] = useState("");
  const [ponderaciones, setPonderaciones] = useState<string[]>([]);

  const [errores, setErrores] = useState<ErroresForm>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [creada, setCreada] = useState<string | null>(null);
  const [modalIAAbierto, setModalIAAbierto] = useState(false);

  useEffect(() => {
    Promise.all([listarCompetenciasCatalogo(), listarOpcionesRespuesta()])
      .then(([comps, ops]) => {
        setCompetencias(comps);
        setOpcionesRespuesta(ops);
      })
      .catch((e) => {
        setErrorGeneral(
          e instanceof ApiError
            ? e.message
            : "No se pudieron cargar los catálogos. Verifique que el backend esté corriendo.",
        );
      });
  }, []);

  const opcionElegida = opcionesRespuesta.find((o) => o.id === Number(idOpcionRespuesta));
  const items = opcionElegida ? [...opcionElegida.items].sort((a, b) => a.orden - b.orden) : [];
  const valores = ponderaciones.map((p) => (p.trim() === "" ? 0 : Number(p)));
  const suma = valores.reduce((a, b) => a + b, 0);
  const sumaValida = items.length > 0 && !valores.some((v) => Number.isNaN(v) || v < 0) && Math.abs(suma - 10) < 0.001;

  async function seleccionarCompetencia(codigo: string) {
    setCodigoCompetencia(codigo);
    setCodigoFactor("");
    setErrores((prev) => ({ ...prev, competencia: undefined, factor: undefined }));
    if (!codigo) {
      setFactores([]);
      return;
    }
    try {
      const facs = await listarFactoresDeCompetencia(codigo);
      setFactores(facs);
    } catch {
      setFactores([]);
    }
  }

  function seleccionarOpcion(id: string) {
    setIdOpcionRespuesta(id);
    setErrores((prev) => ({ ...prev, opcion: undefined, ponderaciones: undefined }));
    const opcion = opcionesRespuesta.find((o) => o.id === Number(id));
    const itemsOrdenados = opcion ? [...opcion.items].sort((a, b) => a.orden - b.orden) : [];
    setPonderaciones(itemsOrdenados.map(() => ""));
  }

  function reiniciar() {
    setCodigoCompetencia("");
    setCodigoFactor("");
    setFactores([]);
    setNombre("");
    setDescripcion("");
    setTextoPregunta("");
    setIdOpcionRespuesta("");
    setPonderaciones([]);
    setErrores({});
    setErrorGeneral(null);
    setCreada(null);
  }

  async function aplicarPreguntaGenerada(pregunta: PreguntaDTO) {
    setModalIAAbierto(false);
    setErrores({});
    setErrorGeneral(null);

    try {
      const facs = await listarFactoresDeCompetencia(pregunta.codigoCompetencia);
      setFactores(facs);
    } catch {
      setFactores([]);
    }

    setCodigoCompetencia(pregunta.codigoCompetencia);
    setCodigoFactor(pregunta.codigoFactor);
    setNombre(pregunta.nombre.toUpperCase());
    setTextoPregunta(pregunta.textoPregunta.toUpperCase());
    setDescripcion((pregunta.descripcion ?? "").toUpperCase());

    const opcionIdStr = String(pregunta.idOpcionRespuesta);
    setIdOpcionRespuesta(opcionIdStr);

    const opcion = opcionesRespuesta.find((o) => o.id === pregunta.idOpcionRespuesta);
    if (opcion) {
      const itemsOrdenados = [...opcion.items].sort((a, b) => a.orden - b.orden);
      setPonderaciones(
        itemsOrdenados.map((item) => {
          const op = pregunta.opcionesPregunta.find((p) => p.orden === item.orden);
          return op ? String(op.ponderacion) : "";
        }),
      );
    } else {
      const ordenadas = [...pregunta.opcionesPregunta].sort((a, b) => a.orden - b.orden);
      setPonderaciones(ordenadas.map((o) => String(o.ponderacion)));
    }
  }

  async function guardar() {
    setErrorGeneral(null);
    const n = nombre.trim();
    const t = textoPregunta.trim();
    const d = descripcion.trim();

    const nuevosErrores: ErroresForm = {};
    if (!codigoCompetencia) nuevosErrores.competencia = "Seleccione una competencia.";
    if (!codigoFactor) nuevosErrores.factor = "Seleccione un factor.";
    if (!n) nuevosErrores.nombre = "Ingrese el nombre de la pregunta.";
    else if (n.length > LIMITES_PREGUNTA.nombre)
      nuevosErrores.nombre = `Máximo ${LIMITES_PREGUNTA.nombre} caracteres.`;
    if (!t) nuevosErrores.enunciado = "Ingrese el texto de la pregunta.";
    else if (t.length > LIMITES_PREGUNTA.textoPregunta)
      nuevosErrores.enunciado = `Máximo ${LIMITES_PREGUNTA.textoPregunta} caracteres.`;
    if (d.length > LIMITES_PREGUNTA.descripcion)
      nuevosErrores.descripcion = `Máximo ${LIMITES_PREGUNTA.descripcion} caracteres.`;
    if (!idOpcionRespuesta) nuevosErrores.opcion = "Seleccione una opción de respuesta.";
    else if (!sumaValida)
      nuevosErrores.ponderaciones = "Las ponderaciones deben ser 0 o positivas y sumar exactamente 10.";

    if (Object.keys(nuevosErrores).length > 0) {
      setErrores(nuevosErrores);
      return;
    }

    setGuardando(true);
    try {
      await crearPregunta({
        codigoCompetencia,
        codigoFactor,
        nombre: n,
        textoPregunta: t,
        descripcion: d === "" ? null : d,
        idOpcionRespuesta: Number(idOpcionRespuesta),
        opcionesPregunta: items.map((item, i) => ({
          orden: item.orden,
          ponderacion: valores[i],
        })),
      });
      setCreada(n);
    } catch (err) {
      if (err instanceof PreguntaDuplicadaError) {
        setErrorGeneral(
          `La pregunta "${n}" ya existe para el factor y la competencia seleccionados (${
            err.campo === "nombre" ? "nombre duplicado" : "texto duplicado"
          }).`,
        );
      } else {
        setErrorGeneral(
          err instanceof ApiError ? err.message : "No se pudo crear la pregunta. Intente nuevamente.",
        );
      }
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <section>
        <header className="mb-7 flex flex-wrap items-center justify-between gap-4 border-b-2 border-slate-900/80 pb-4">
          <div className="space-y-0.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
              Banco de Preguntas
            </p>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
              Dar de Alta Pregunta
            </h1>
            <p className="text-xs text-slate-500">
              Complete los datos de la pregunta y defina sus opciones de respuesta y ponderaciones.
            </p>
          </div>

          <Link href="/consultores/preguntas" className={BOTON_NEUTRO}>
            <span>&larr;</span>
            <span>Volver a Gestionar Preguntas</span>
          </Link>
        </header>

        <div className="space-y-6">
          {errorGeneral && (
            <div className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
              {errorGeneral}
            </div>
          )}

          <div className="grid gap-5 md:grid-cols-3">
            <div>
              <Etiqueta texto="Competencia" requerido />
              <select
                className={campoConError(errores.competencia)}
                value={codigoCompetencia}
                onChange={(e) => void seleccionarCompetencia(e.target.value)}
              >
                <option value="">Seleccionar competencia</option>
                {competencias.map((c) => (
                  <option key={c.codigo} value={c.codigo}>
                    {c.nombre}
                  </option>
                ))}
              </select>
              <MensajeError texto={errores.competencia} />
            </div>

            <div>
              <Etiqueta texto="Factor" requerido />
              <select
                className={campoConError(errores.factor)}
                value={codigoFactor}
                onChange={(e) => {
                  setCodigoFactor(e.target.value);
                  setErrores((prev) => ({ ...prev, factor: undefined }));
                }}
                disabled={!codigoCompetencia}
              >
                <option value="">Seleccionar factor</option>
                {factores.map((f) => (
                  <option key={f.codigo} value={f.codigo}>
                    {f.nombre}
                  </option>
                ))}
              </select>
              <MensajeError texto={errores.factor} />
            </div>

            <div>
              <Etiqueta texto="Nombre de pregunta" requerido />
              <input
                className={`${campoConError(errores.nombre)} uppercase`}
                placeholder="Nombre de la pregunta"
                maxLength={LIMITES_PREGUNTA.nombre}
                value={nombre}
                onChange={(e) => {
                  setNombre(e.target.value.toUpperCase());
                  setErrores((prev) => ({ ...prev, nombre: undefined }));
                }}
              />
              <MensajeError texto={errores.nombre} />
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <Etiqueta texto="Descripción" />
              <textarea
                className={`${campoConError(errores.descripcion)} h-28 uppercase`}
                placeholder="Escriba una descripción..."
                maxLength={LIMITES_PREGUNTA.descripcion}
                value={descripcion}
                onChange={(e) => {
                  setDescripcion(e.target.value.toUpperCase());
                  setErrores((prev) => ({ ...prev, descripcion: undefined }));
                }}
              />
              <MensajeError texto={errores.descripcion} />
            </div>

            <div>
              <Etiqueta texto="Pregunta" requerido />
              <textarea
                className={`${campoConError(errores.enunciado)} h-28 uppercase`}
                placeholder="Escriba una pregunta..."
                maxLength={LIMITES_PREGUNTA.textoPregunta}
                value={textoPregunta}
                onChange={(e) => {
                  setTextoPregunta(e.target.value.toUpperCase());
                  setErrores((prev) => ({ ...prev, enunciado: undefined }));
                }}
              />
              <MensajeError texto={errores.enunciado} />
            </div>
          </div>

          <div className="max-w-xs">
            <Etiqueta texto="Respuesta" requerido />
            <select
              className={campoConError(errores.opcion)}
              value={idOpcionRespuesta}
              onChange={(e) => seleccionarOpcion(e.target.value)}
            >
              <option value="">Seleccionar respuesta</option>
              {opcionesRespuesta.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.nombre}
                </option>
              ))}
            </select>
            <MensajeError texto={errores.opcion} />
          </div>

          {items.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-800">Opciones</h2>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    sumaValida ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                  }`}
                >
                  Suma de ponderaciones: {Number.isNaN(suma) ? "inválida" : suma} / 10
                </span>
              </div>

              <div className="border-y border-slate-200">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-semibold text-slate-600">
                      <th className="w-20 px-4 py-3">Orden</th>
                      <th className="px-4 py-3">Descripción</th>
                      <th className="w-44 px-4 py-3">Ponderación</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {items.map((item, i) => (
                      <tr key={item.orden} className="hover:bg-slate-50/70">
                        <td className="px-4 py-2.5 font-mono text-sm font-semibold text-slate-600">
                          {String.fromCharCode(97 + i)}
                        </td>
                        <td className="px-4 py-2.5 font-medium text-slate-800">
                          {item.descripcion}
                        </td>
                        <td className="px-4 py-2.5">
                          <input
                            type="number"
                            min={0}
                            max={10}
                            step="any"
                            className={campoConError(undefined, "w-28")}
                            value={ponderaciones[i] ?? ""}
                            onChange={(e) => {
                              setPonderaciones((prev) =>
                                prev.map((val, idx) => (idx === i ? e.target.value : val)),
                              );
                              setErrores((prev) => ({ ...prev, ponderaciones: undefined }));
                            }}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <MensajeError texto={errores.ponderaciones} />
            </section>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5">
            <button
              type="button"
              className={BOTON_NEUTRO}
              onClick={() => setModalIAAbierto(true)}
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z"
                />
              </svg>
              <span>Generar con IA</span>
            </button>

            <div className="flex items-center gap-3">
              <button
                type="button"
                className={BOTON_CANCELAR}
                onClick={() => router.push("/consultores/preguntas")}
              >
                Cancelar
              </button>
              <button
                type="button"
                className={BOTON_PRINCIPAL}
                onClick={() => void guardar()}
                disabled={guardando}
              >
                {guardando ? "Guardando..." : "Aceptar"}
              </button>
            </div>
          </div>
        </div>
      </section>

      {modalIAAbierto && (
        <ModalGenerarPreguntaIA
          competencias={competencias}
          codigoCompetenciaInicial={codigoCompetencia}
          codigoFactorInicial={codigoFactor}
          descripcionContexto={descripcion}
          idOpcionRespuestaPreferida={idOpcionRespuesta ? Number(idOpcionRespuesta) : undefined}
          onGenerada={(pregunta) => void aplicarPreguntaGenerada(pregunta)}
          onCancelar={() => setModalIAAbierto(false)}
        />
      )}

      {creada && (
        <DialogoMensaje
          tipo="exito"
          titulo="Aceptado"
          texto={`La pregunta ${creada} se ha creado correctamente, ¿Desea cargar otra?`}
          textoCancelar="No"
          textoAceptar="Sí"
          onCancelar={() => router.push("/consultores/preguntas")}
          onAceptar={reiniciar}
        />
      )}
    </div>
  );
}
