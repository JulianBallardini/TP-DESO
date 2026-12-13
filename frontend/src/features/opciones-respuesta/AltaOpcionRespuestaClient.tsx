"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DialogoMensaje } from "@/components/ui/DialogoMensaje";
import {
  BOTON_CANCELAR,
  BOTON_NEUTRO,
  BOTON_PRINCIPAL,
  CAMPO,
  campoConError,
} from "@/components/ui/estilos";
import { emitirAlertaSonora } from "@/lib/alertaSonora";
import { ApiError } from "@/lib/apiClient";
import {
  crearOpcionRespuesta,
  LIMITES_OPCION_RESPUESTA,
} from "@/services/opcionRespuestaService";

interface ErroresForm {
  nombre?: string;
  descripcion?: string;
  items?: string;
}

function Etiqueta({
  htmlFor,
  texto,
  requerido,
}: {
  htmlFor: string;
  texto: string;
  requerido?: boolean;
}) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-semibold text-slate-700">
      {texto} {requerido && <span className="text-red-500">(*)</span>}
    </label>
  );
}

function MensajeError({ texto }: { texto?: string }) {
  return texto ? <p className="mt-1.5 text-xs font-medium text-red-600">{texto}</p> : null;
}

export function AltaOpcionRespuestaClient() {
  const router = useRouter();
  const nombreRef = useRef<HTMLInputElement>(null);

  const [nombre, setNombre] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [items, setItems] = useState<string[]>(["", ""]);

  const [errores, setErrores] = useState<ErroresForm>({});
  const [errorDialogo, setErrorDialogo] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [creadaNombre, setCreadaNombre] = useState<string | null>(null);

  function actualizarItem(indice: number, valor: string) {
    setItems((prev) => prev.map((it, i) => (i === indice ? valor : it)));
    setErrores((prev) => ({ ...prev, items: undefined }));
  }

  function agregarItem() {
    setItems((prev) => [...prev, ""]);
    setErrores((prev) => ({ ...prev, items: undefined }));
  }

  function quitarItem(indice: number) {
    if (items.length <= LIMITES_OPCION_RESPUESTA.minItems) return;
    setItems((prev) => prev.filter((_, i) => i !== indice));
  }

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

  function reiniciar() {
    setNombre("");
    setDescripcion("");
    setItems(["", ""]);
    setErrores({});
    setErrorDialogo(null);
    setCreadaNombre(null);
    window.setTimeout(() => nombreRef.current?.focus(), 0);
  }

  async function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (guardando) return;

    const n = nombre.trim().toUpperCase();
    const d = descripcion.trim();

    const nuevosErrores: ErroresForm = {};
    if (!n) {
      nuevosErrores.nombre = "Debe ingresar el nombre de la escala.";
    } else if (n.length > LIMITES_OPCION_RESPUESTA.nombre) {
      nuevosErrores.nombre = `Máximo ${LIMITES_OPCION_RESPUESTA.nombre} caracteres.`;
    }

    if (!d) {
      nuevosErrores.descripcion = "Debe ingresar la descripción de la escala.";
    } else if (d.length > LIMITES_OPCION_RESPUESTA.descripcion) {
      nuevosErrores.descripcion = `Máximo ${LIMITES_OPCION_RESPUESTA.descripcion} caracteres.`;
    }

    if (items.length < LIMITES_OPCION_RESPUESTA.minItems) {
      nuevosErrores.items = "La escala debe tener al menos dos ítems.";
    } else {
      const vistas = new Set<string>();
      for (let i = 0; i < items.length; i++) {
        const texto = items[i].trim();
        if (!texto) {
          nuevosErrores.items = `Debe completar la descripción del ítem ${i + 1}.`;
          break;
        }
        if (texto.length > LIMITES_OPCION_RESPUESTA.itemDescripcion) {
          nuevosErrores.items = `El ítem ${i + 1} admite hasta ${LIMITES_OPCION_RESPUESTA.itemDescripcion} caracteres.`;
          break;
        }
        const clave = texto.toUpperCase();
        if (vistas.has(clave)) {
          nuevosErrores.items = `La descripción "${texto}" está repetida en la escala.`;
          break;
        }
        vistas.add(clave);
      }
    }

    if (Object.keys(nuevosErrores).length > 0) {
      setErrores(nuevosErrores);
      emitirAlertaSonora();
      return;
    }

    setGuardando(true);
    try {
      await crearOpcionRespuesta({
        nombre: n,
        descripcion: d,
        activo: true,
        items: items.map((texto, idx) => ({
          orden: idx + 1,
          descripcion: texto.trim(),
        })),
      });
      setCreadaNombre(n);
    } catch (err) {
      setErrorDialogo(
        err instanceof ApiError
          ? err.message
          : "No se pudo crear la opción de respuesta. Intente nuevamente.",
      );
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
              Catálogo de Escalas
            </p>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
              Dar de Alta Opción de Respuesta
            </h1>
            <p className="text-xs text-slate-500">
              Defina una nueva escala de evaluación con al menos dos ítems ordenados consecutivamente.
            </p>
          </div>

          <Link href="/consultores/opciones-respuesta" className={BOTON_NEUTRO}>
            <span>&larr;</span>
            <span>Volver a Opciones de Respuesta</span>
          </Link>
        </header>

        <form onSubmit={(e) => void guardar(e)} className="space-y-6" noValidate>
          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <Etiqueta htmlFor="opcion-nombre" texto="Nombre de la escala" requerido />
              <input
                ref={nombreRef}
                id="opcion-nombre"
                type="text"
                autoFocus
                maxLength={LIMITES_OPCION_RESPUESTA.nombre}
                placeholder="Ej: ESCALA_FRECUENCIA"
                value={nombre}
                onChange={(e) => {
                  setNombre(e.target.value.toUpperCase());
                  setErrores((prev) => ({ ...prev, nombre: undefined }));
                }}
                className={`${campoConError(errores.nombre)} uppercase`}
              />
              <MensajeError texto={errores.nombre} />
            </div>

            <div>
              <Etiqueta htmlFor="opcion-descripcion" texto="Descripción" requerido />
              <input
                id="opcion-descripcion"
                type="text"
                maxLength={LIMITES_OPCION_RESPUESTA.descripcion}
                placeholder="Ej: Escala de frecuencia de 5 niveles"
                value={descripcion}
                onChange={(e) => {
                  setDescripcion(e.target.value);
                  setErrores((prev) => ({ ...prev, descripcion: undefined }));
                }}
                className={campoConError(errores.descripcion)}
              />
              <MensajeError texto={errores.descripcion} />
            </div>
          </div>

          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Ítems de la escala <span className="text-red-500">(*)</span>
                </h2>
                <p className="text-xs text-slate-500">
                  Mínimo 2 ítems con descripciones únicas y orden consecutivo (1, 2, ...).
                </p>
              </div>
              <button type="button" onClick={agregarItem} className={BOTON_NEUTRO}>
                + Agregar ítem
              </button>
            </div>

            <div className="space-y-2.5">
              {items.map((texto, idx) => (
                <div
                  key={idx}
                  className="flex flex-wrap items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 sm:flex-nowrap"
                >
                  <span className="flex h-9 w-11 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white font-mono text-xs font-bold text-slate-700">
                    #{idx + 1}
                  </span>

                  <input
                    type="text"
                    maxLength={LIMITES_OPCION_RESPUESTA.itemDescripcion}
                    aria-label={`Descripción del ítem ${idx + 1}`}
                    placeholder={`Descripción de la opción ${idx + 1}`}
                    value={texto}
                    onChange={(e) => actualizarItem(idx, e.target.value)}
                    className={CAMPO}
                  />

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moverItem(idx, -1)}
                      aria-label={`Subir ítem ${idx + 1}`}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                    >
                      &uarr;
                    </button>
                    <button
                      type="button"
                      disabled={idx === items.length - 1}
                      onClick={() => moverItem(idx, 1)}
                      aria-label={`Bajar ítem ${idx + 1}`}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                    >
                      &darr;
                    </button>
                    <button
                      type="button"
                      disabled={items.length <= LIMITES_OPCION_RESPUESTA.minItems}
                      onClick={() => quitarItem(idx)}
                      className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-800 hover:bg-red-100 disabled:opacity-40"
                    >
                      Quitar
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <MensajeError texto={errores.items} />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-5">
            <button
              type="button"
              className={BOTON_CANCELAR}
              onClick={() => router.push("/consultores/opciones-respuesta")}
            >
              Cancelar
            </button>
            <button type="submit" className={BOTON_PRINCIPAL} disabled={guardando}>
              {guardando ? "Guardando..." : "Aceptar"}
            </button>
          </div>
        </form>
      </section>

      {errorDialogo && (
        <DialogoMensaje
          tipo="error"
          titulo="Error"
          texto={errorDialogo}
          onAceptar={() => setErrorDialogo(null)}
        />
      )}

      {creadaNombre && (
        <DialogoMensaje
          tipo="exito"
          titulo="Aceptado"
          texto={`La escala ${creadaNombre} se ha creado correctamente. ¿Desea cargar otra?`}
          textoCancelar="No"
          textoAceptar="Sí"
          onCancelar={() => router.push("/consultores/opciones-respuesta")}
          onAceptar={reiniciar}
        />
      )}
    </div>
  );
}
