"use client";

import { useEffect, useState, type FormEvent } from "react";
import { DialogoMensaje } from "@/components/ui/DialogoMensaje";
import {
  BOTON_CANCELAR,
  BOTON_PRINCIPAL,
  CAMPO,
  campoConError,
} from "@/components/ui/estilos";
import { ApiError } from "@/lib/apiClient";
import {
  LIMITES_OPCION_RESPUESTA,
  modificarOpcionRespuesta,
} from "@/services/opcionRespuestaService";
import type { OpcionRespuestaDTO } from "@/types/opcionRespuesta";

interface Props {
  opcion: OpcionRespuestaDTO;
  onGuardada: () => void;
  onCancelar: () => void;
}

interface ItemEditable {
  ordenOriginal: number;
  descripcion: string;
}

export function ModalEditarOpcionRespuesta({ opcion, onGuardada, onCancelar }: Props) {
  const ordenados = [...opcion.items].sort((a, b) => a.orden - b.orden);
  const baseOrden = ordenados.length > 0 ? ordenados[0].orden : 1;

  const [descripcion, setDescripcion] = useState(opcion.descripcion ?? "");
  const [items, setItems] = useState<ItemEditable[]>(() =>
    ordenados.map((item) => ({
      ordenOriginal: item.orden,
      descripcion: item.descripcion,
    })),
  );
  const [guardando, setGuardando] = useState(false);
  const [aviso, setAviso] = useState<{ mensaje: string; detalles?: string[] } | null>(null);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !guardando && !aviso) {
        onCancelar();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [guardando, aviso, onCancelar]);

  function moverItem(indice: number, direccion: -1 | 1) {
    const destino = indice + direccion;
    if (destino < 0 || destino >= items.length) return;
    setItems((prev) => {
      const copia = [...prev];
      const [movido] = copia.splice(indice, 1);
      copia.splice(destino, 0, movido);
      return copia;
    });
  }

  function actualizarDescripcionItem(indice: number, valor: string) {
    setItems((prev) =>
      prev.map((item, i) => (i === indice ? { ...item, descripcion: valor } : item)),
    );
  }

  async function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (guardando) return;

    const descTrim = descripcion.trim();
    const detalles: string[] = [];

    if (!descTrim) {
      detalles.push("Descripción de la escala es obligatoria.");
    } else if (descTrim.length > LIMITES_OPCION_RESPUESTA.descripcion) {
      detalles.push(
        `Descripción de la escala (máximo ${LIMITES_OPCION_RESPUESTA.descripcion} caracteres).`,
      );
    }

    const descripcionesVistas = new Set<string>();
    items.forEach((item, idx) => {
      const d = item.descripcion.trim();
      if (!d) {
        detalles.push(`Descripción del ítem ${idx + 1} es obligatoria.`);
      } else {
        if (d.length > LIMITES_OPCION_RESPUESTA.itemDescripcion) {
          detalles.push(
            `Ítem ${idx + 1} (máximo ${LIMITES_OPCION_RESPUESTA.itemDescripcion} caracteres).`,
          );
        }
        const clave = d.toUpperCase();
        if (descripcionesVistas.has(clave)) {
          detalles.push(`La descripción "${d}" está repetida en la escala.`);
        }
        descripcionesVistas.add(clave);
      }
    });

    if (detalles.length > 0) {
      setAviso({
        mensaje: "Corrija los siguientes errores antes de guardar:",
        detalles,
      });
      return;
    }

    setGuardando(true);
    try {
      await modificarOpcionRespuesta(opcion.id, {
        nombre: opcion.nombre,
        descripcion: descTrim,
        items: items.map((item, idx) => ({
          orden: baseOrden + idx,
          descripcion: item.descripcion.trim(),
          ordenOriginal: item.ordenOriginal,
        })),
      });
      onGuardada();
    } catch (err) {
      setAviso({
        mensaje:
          err instanceof ApiError
            ? err.message
            : "No se pudo actualizar la opción de respuesta.",
      });
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-editar-opcion-titulo"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <header className="border-b border-slate-200 bg-slate-50 px-6 py-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
            Modificar Opción de Respuesta
          </p>
          <h2 id="modal-editar-opcion-titulo" className="text-lg font-extrabold text-slate-900">
            {opcion.nombre}
          </h2>
          <p className="text-xs text-slate-500">
            Puede editar la descripción, modificar el texto de los ítems existentes y reordenarlos.
          </p>
        </header>

        <form onSubmit={(e) => void guardar(e)} className="space-y-5 p-6" noValidate>
          <div>
            <label htmlFor="edit-opcion-nombre" className="mb-1.5 block text-sm font-semibold text-slate-700">
              Nombre (solo lectura)
            </label>
            <input
              id="edit-opcion-nombre"
              type="text"
              value={opcion.nombre}
              disabled
              className={CAMPO}
            />
          </div>

          <div>
            <label htmlFor="edit-opcion-desc" className="mb-1.5 block text-sm font-semibold text-slate-700">
              Descripción <span className="text-red-500">(*)</span>
            </label>
            <textarea
              id="edit-opcion-desc"
              maxLength={LIMITES_OPCION_RESPUESTA.descripcion}
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              className={`${campoConError(undefined)} h-20`}
            />
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-800">
                Ítems de la escala ({items.length})
              </h3>
              <span className="text-[11px] text-slate-500">
                El sistema conserva la cantidad fija de ítems de la escala.
              </span>
            </div>

            <div className="space-y-2.5">
              {items.map((item, idx) => (
                <div
                  key={item.ordenOriginal}
                  className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5"
                >
                  <span className="flex h-8 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white font-mono text-xs font-bold text-slate-700">
                    {baseOrden + idx}
                  </span>

                  <input
                    type="text"
                    maxLength={LIMITES_OPCION_RESPUESTA.itemDescripcion}
                    aria-label={`Descripción del ítem ${baseOrden + idx}`}
                    value={item.descripcion}
                    onChange={(e) => actualizarDescripcionItem(idx, e.target.value)}
                    className={CAMPO}
                  />

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moverItem(idx, -1)}
                      aria-label={`Subir ítem ${baseOrden + idx}`}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                    >
                      &uarr;
                    </button>
                    <button
                      type="button"
                      disabled={idx === items.length - 1}
                      onClick={() => moverItem(idx, 1)}
                      aria-label={`Bajar ítem ${baseOrden + idx}`}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                    >
                      &darr;
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onCancelar}
              disabled={guardando}
              className={BOTON_CANCELAR}
            >
              Cancelar
            </button>
            <button type="submit" disabled={guardando} className={BOTON_PRINCIPAL}>
              {guardando ? "Guardando..." : "Guardar cambios"}
            </button>
          </div>
        </form>
      </div>

      {aviso && (
        <DialogoMensaje
          tipo="error"
          titulo="Validación"
          texto={aviso.mensaje}
          detalles={aviso.detalles}
          onAceptar={() => setAviso(null)}
        />
      )}
    </div>
  );
}
