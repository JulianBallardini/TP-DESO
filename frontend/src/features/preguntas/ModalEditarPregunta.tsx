"use client";

import { useEffect, useState, type FormEvent } from "react";
import { DialogoMensaje } from "@/components/ui/DialogoMensaje";
import { BOTON_CANCELAR, BOTON_PRINCIPAL, CAMPO } from "@/components/ui/estilos";
import { LIMITES_PREGUNTA } from "@/constants/preguntas";
import { ApiError } from "@/lib/apiClient";
import { listarOpcionesRespuesta } from "@/services/catalogoService";
import { modificarPregunta, PreguntaDuplicadaError } from "@/services/preguntaService";
import type { OpcionRespuestaDTO } from "@/types/opcionRespuesta";
import type { PreguntaDTO } from "@/types/pregunta";

interface Props {
  pregunta: PreguntaDTO;
  onGuardada: () => void;
  onCancelar: () => void;
}

interface Aviso {
  mensaje: string;
  detalles?: string[];
}

export default function ModalEditarPregunta({ pregunta, onGuardada, onCancelar }: Props) {
  const [opciones, setOpciones] = useState<OpcionRespuestaDTO[]>([]);
  const [nombre, setNombre] = useState(pregunta.nombre);
  const [textoPregunta, setTextoPregunta] = useState(pregunta.textoPregunta);
  const [descripcion, setDescripcion] = useState(pregunta.descripcion ?? "");
  const [idOpcion, setIdOpcion] = useState(String(pregunta.idOpcionRespuesta));
  const [ponderaciones, setPonderaciones] = useState<string[]>(() =>
    [...pregunta.opcionesPregunta]
      .sort((a, b) => a.orden - b.orden)
      .map((o) => String(o.ponderacion)),
  );
  const [guardando, setGuardando] = useState(false);
  const [aviso, setAviso] = useState<Aviso | null>(null);

  useEffect(() => {
    listarOpcionesRespuesta()
      .then(setOpciones)
      .catch((e) => {
        setAviso({
          mensaje:
            e instanceof ApiError
              ? e.message
              : "No se pudieron cargar las opciones de respuesta.",
        });
      });
  }, []);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !guardando && !aviso) onCancelar();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [guardando, aviso, onCancelar]);

  const opcionElegida = opciones.find((o) => o.id === Number(idOpcion));
  const items = opcionElegida ? [...opcionElegida.items].sort((a, b) => a.orden - b.orden) : [];
  const valores = ponderaciones.map((p) => (p.trim() === "" ? 0 : Number(p)));
  const suma = valores.reduce((a, b) => a + b, 0);

  const elegirOpcion = (id: string) => {
    setIdOpcion(id);
    const opcion = opciones.find((o) => o.id === Number(id));
    const itemsOrdenados = opcion ? [...opcion.items].sort((a, b) => a.orden - b.orden) : [];
    if (Number(id) === pregunta.idOpcionRespuesta) {
      setPonderaciones(
        itemsOrdenados.map((item) => {
          const existente = pregunta.opcionesPregunta.find((op) => op.orden === item.orden);
          return existente ? String(existente.ponderacion) : "";
        }),
      );
    } else {
      setPonderaciones(itemsOrdenados.map(() => ""));
    }
  };

  const cambiarPonderacion = (indice: number, valor: string) => {
    setPonderaciones(ponderaciones.map((p, i) => (i === indice ? valor : p)));
  };

  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    const n = nombre.trim();
    const t = textoPregunta.trim();
    const d = descripcion.trim();

    const faltan: string[] = [];
    if (!n) faltan.push("Nombre de pregunta");
    if (!t) faltan.push("Pregunta");
    if (!idOpcion) faltan.push("Opciones de respuesta");
    if (faltan.length > 0) {
      setAviso({
        mensaje: "Debe completar todos los campos obligatorios marcados con (*).",
        detalles: faltan,
      });
      return;
    }

    const excedidos: string[] = [];
    if (n.length > LIMITES_PREGUNTA.nombre)
      excedidos.push(`Nombre de pregunta (máximo ${LIMITES_PREGUNTA.nombre} caracteres)`);
    if (t.length > LIMITES_PREGUNTA.textoPregunta)
      excedidos.push(`Pregunta (máximo ${LIMITES_PREGUNTA.textoPregunta} caracteres)`);
    if (d.length > LIMITES_PREGUNTA.descripcion)
      excedidos.push(`Descripción (máximo ${LIMITES_PREGUNTA.descripcion} caracteres)`);
    if (excedidos.length > 0) {
      setAviso({
        mensaje: "Algunos de los campos exceden su longitud máxima.",
        detalles: excedidos,
      });
      return;
    }

    const invalidas = valores.some((v) => Number.isNaN(v) || v < 0);
    if (items.length === 0 || invalidas || Math.abs(suma - 10) > 0.001) {
      setAviso({
        mensaje: "Las ponderaciones deben ser 0 o positivas y sumar exactamente 10 puntos.",
        detalles: [`Suma actual: ${Number.isNaN(suma) ? "inválida" : suma}`],
      });
      return;
    }

    setGuardando(true);
    try {
      await modificarPregunta(pregunta.idPregunta, {
        nombre: n,
        textoPregunta: t,
        descripcion: d === "" ? null : d,
        idOpcionRespuesta: Number(idOpcion),
        opcionesPregunta: items.map((item, i) => ({
          orden: item.orden,
          ponderacion: valores[i],
        })),
      });
      onGuardada();
    } catch (err) {
      if (err instanceof PreguntaDuplicadaError) {
        setAviso({
          mensaje: `La pregunta "${n}" ya existe para el factor y la competencia seleccionados.`,
          detalles: [
            err.campo === "nombre"
              ? "Ya existe una pregunta con ese nombre"
              : "Ya existe una pregunta con ese texto",
          ],
        });
      } else {
        setAviso({
          mensaje:
            err instanceof ApiError
              ? err.message
              : "No se pudo modificar la pregunta. Intente nuevamente.",
        });
      }
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs animate-dialogo-in">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-editar-titulo"
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        <header className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4">
          <div>
            <h3 id="modal-editar-titulo" className="text-base font-bold text-slate-900">
              Modificar Pregunta
            </h3>
            <p className="text-xs text-slate-500">
              Actualice los datos y ponderaciones de la pregunta seleccionada.
            </p>
          </div>
          <button
            type="button"
            onClick={onCancelar}
            aria-label="Cerrar"
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-200/60 hover:text-slate-600"
          >
            ✕
          </button>
        </header>

        <form onSubmit={guardar} className="space-y-4 p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Competencia (Sólo lectura)
              </label>
              <input
                type="text"
                readOnly
                value={pregunta.nombreCompetencia}
                className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2 text-sm text-slate-600"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Factor (Sólo lectura)
              </label>
              <input
                type="text"
                readOnly
                value={pregunta.nombreFactor}
                className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2 text-sm text-slate-600"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="edit-nombre" className="block text-sm font-semibold text-slate-700">
              Nombre de pregunta <span className="text-red-500">(*)</span>
            </label>
            <input
              id="edit-nombre"
              type="text"
              maxLength={LIMITES_PREGUNTA.nombre}
              value={nombre}
              onChange={(e) => setNombre(e.target.value.toUpperCase())}
              className={`${CAMPO} uppercase`}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="edit-desc" className="block text-sm font-semibold text-slate-700">
                Descripción
              </label>
              <textarea
                id="edit-desc"
                rows={3}
                maxLength={LIMITES_PREGUNTA.descripcion}
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value.toUpperCase())}
                className={`${CAMPO} uppercase`}
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="edit-texto" className="block text-sm font-semibold text-slate-700">
                Pregunta <span className="text-red-500">(*)</span>
              </label>
              <textarea
                id="edit-texto"
                rows={3}
                maxLength={LIMITES_PREGUNTA.textoPregunta}
                value={textoPregunta}
                onChange={(e) => setTextoPregunta(e.target.value.toUpperCase())}
                className={`${CAMPO} uppercase`}
              />
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="edit-opciones" className="block text-sm font-semibold text-slate-700">
                Respuesta / Opciones <span className="text-red-500">(*)</span>
              </label>
              <select
                id="edit-opciones"
                value={idOpcion}
                onChange={(e) => elegirOpcion(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800"
              >
                <option value="">Seleccionar opción de respuesta</option>
                {opciones.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.nombre}
                  </option>
                ))}
              </select>
            </div>

            {items.length > 0 && (
              <>
                <div className="border-y border-slate-200">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 text-xs font-semibold text-slate-600">
                      <tr>
                        <th className="px-3.5 py-2.5">Orden</th>
                        <th className="px-3.5 py-2.5">Descripción</th>
                        <th className="px-3.5 py-2.5">Ponderación</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {items.map((item, index) => (
                        <tr key={item.orden}>
                          <td className="px-3.5 py-2 font-mono text-xs text-slate-500">
                            {String.fromCharCode(97 + index)}
                          </td>
                          <td className="px-3.5 py-2 font-medium text-slate-800">
                            {item.descripcion}
                          </td>
                          <td className="px-3.5 py-1.5">
                            <input
                              type="number"
                              min={0}
                              max={10}
                              step="any"
                              value={ponderaciones[index] ?? ""}
                              onChange={(e) => cambiarPonderacion(index, e.target.value)}
                              className="w-24 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-sm text-slate-900"
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p
                  className={`text-xs font-semibold ${
                    Math.abs(suma - 10) < 0.001 ? "text-emerald-600" : "text-amber-600"
                  }`}
                >
                  Suma actual de ponderaciones: {Number.isNaN(suma) ? "inválida" : suma} / 10 puntos
                </p>
              </>
            )}
          </div>

          <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              disabled={guardando}
              onClick={onCancelar}
              className={BOTON_CANCELAR}
            >
              Cancelar
            </button>
            <button type="submit" disabled={guardando} className={BOTON_PRINCIPAL}>
              {guardando ? "Guardando..." : "Aceptar"}
            </button>
          </div>
        </form>
      </div>

      {aviso && (
        <DialogoMensaje
          tipo="error"
          titulo="Error"
          texto={aviso.mensaje}
          detalles={aviso.detalles}
          onAceptar={() => setAviso(null)}
        />
      )}
    </div>
  );
}
