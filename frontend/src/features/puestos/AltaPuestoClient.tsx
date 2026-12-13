"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DialogoMensaje } from "@/components/ui/DialogoMensaje";
import {
  BOTON_CANCELAR,
  BOTON_NEUTRO,
  BOTON_PRINCIPAL,
  CAMPO,
  campoConError,
  CELDA,
  CELDA_ENCABEZADO,
  TABLA,
} from "@/components/ui/estilos";
import { emitirAlertaSonora } from "@/lib/alertaSonora";
import { ApiError } from "@/lib/apiClient";
import { listarCompetenciasCatalogo } from "@/services/catalogoService";
import {
  crearPuesto,
  LIMITES_PUESTO,
  PuestoDuplicadoError,
} from "@/services/puestoService";
import type { CompetenciaDTO } from "@/types/competencia";

interface CaracteristicaSeleccionada {
  codigoCompetencia: string;
  nombreCompetencia: string;
  ponderacion: string;
}

interface ErroresForm {
  codigo?: string;
  nombre?: string;
  empresa?: string;
  descripcion?: string;
  caracteristicas?: string;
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

export function AltaPuestoClient() {
  const router = useRouter();
  const codigoRef = useRef<HTMLInputElement>(null);

  const [competencias, setCompetencias] = useState<CompetenciaDTO[]>([]);
  const [cargandoCatalogo, setCargandoCatalogo] = useState(true);

  const [codigo, setCodigo] = useState("");
  const [nombre, setNombre] = useState("");
  const [empresa, setEmpresa] = useState("");
  const [descripcion, setDescripcion] = useState("");

  const [codigoCompElegida, setCodigoCompElegida] = useState("");
  const [ponderacionInput, setPonderacionInput] = useState("");
  const [caracteristicas, setCaracteristicas] = useState<CaracteristicaSeleccionada[]>([]);
  const [errorCaracteristicaLocal, setErrorCaracteristicaLocal] = useState<string | null>(null);

  const [errores, setErrores] = useState<ErroresForm>({});
  const [errorDialogo, setErrorDialogo] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [mensajeExito, setMensajeExito] = useState<string | null>(null);

  useEffect(() => {
    listarCompetenciasCatalogo()
      .then((lista) => setCompetencias(lista))
      .catch((err) => {
        setErrorDialogo(
          err instanceof ApiError
            ? err.message
            : "No se pudieron cargar las competencias activas. Verifique que el backend esté corriendo.",
        );
      })
      .finally(() => setCargandoCatalogo(false));
  }, []);

  const competenciasDisponibles = competencias.filter(
    (c) => !caracteristicas.some((sel) => sel.codigoCompetencia === c.codigo),
  );

  function agregarCaracteristica() {
    setErrorCaracteristicaLocal(null);

    if (!codigoCompElegida) {
      setErrorCaracteristicaLocal("Seleccione una competencia.");
      emitirAlertaSonora();
      return;
    }

    const valorNum = Number(ponderacionInput);
    if (
      ponderacionInput.trim() === "" ||
      !Number.isFinite(valorNum) ||
      valorNum < LIMITES_PUESTO.ponderacionMin ||
      valorNum > LIMITES_PUESTO.ponderacionMax
    ) {
      setErrorCaracteristicaLocal("La ponderación mínima debe ser un número entre 0 y 10.");
      emitirAlertaSonora();
      return;
    }

    if (caracteristicas.some((c) => c.codigoCompetencia === codigoCompElegida)) {
      setErrorCaracteristicaLocal(`La competencia ${codigoCompElegida} ya fue agregada.`);
      emitirAlertaSonora();
      return;
    }

    const comp = competencias.find((c) => c.codigo === codigoCompElegida);
    if (!comp) return;

    setCaracteristicas((prev) => [
      ...prev,
      {
        codigoCompetencia: comp.codigo,
        nombreCompetencia: comp.nombre,
        ponderacion: String(valorNum),
      },
    ]);
    setCodigoCompElegida("");
    setPonderacionInput("");
    setErrores((prev) => ({ ...prev, caracteristicas: undefined }));
  }

  function actualizarPonderacion(codigoComp: string, valor: string) {
    setCaracteristicas((prev) =>
      prev.map((c) => (c.codigoCompetencia === codigoComp ? { ...c, ponderacion: valor } : c)),
    );
    setErrores((prev) => ({ ...prev, caracteristicas: undefined }));
  }

  function quitarCaracteristica(codigoComp: string) {
    setCaracteristicas((prev) => prev.filter((c) => c.codigoCompetencia !== codigoComp));
  }

  function reiniciar() {
    setCodigo("");
    setNombre("");
    setEmpresa("");
    setDescripcion("");
    setCodigoCompElegida("");
    setPonderacionInput("");
    setCaracteristicas([]);
    setErrorCaracteristicaLocal(null);
    setErrores({});
    setErrorDialogo(null);
    setMensajeExito(null);
    window.setTimeout(() => codigoRef.current?.focus(), 0);
  }

  async function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (guardando) return;

    const c = codigo.trim().toUpperCase();
    const n = nombre.trim().toUpperCase();
    const emp = empresa.trim().toUpperCase();
    const d = descripcion.trim().toUpperCase();

    const nuevosErrores: ErroresForm = {};
    if (!c) {
      nuevosErrores.codigo = "Debe ingresar el código del puesto.";
    } else if (c.length > LIMITES_PUESTO.codigo) {
      nuevosErrores.codigo = `Máximo ${LIMITES_PUESTO.codigo} caracteres.`;
    }

    if (!n) {
      nuevosErrores.nombre = "Debe ingresar el nombre del puesto.";
    } else if (n.length > LIMITES_PUESTO.nombre) {
      nuevosErrores.nombre = `Máximo ${LIMITES_PUESTO.nombre} caracteres.`;
    }

    if (!emp) {
      nuevosErrores.empresa = "Debe ingresar la empresa.";
    } else if (emp.length > LIMITES_PUESTO.empresa) {
      nuevosErrores.empresa = `Máximo ${LIMITES_PUESTO.empresa} caracteres.`;
    }

    if (!d) {
      nuevosErrores.descripcion = "Debe ingresar la descripción del puesto.";
    } else if (d.length > LIMITES_PUESTO.descripcion) {
      nuevosErrores.descripcion = `Máximo ${LIMITES_PUESTO.descripcion} caracteres.`;
    }

    if (caracteristicas.length === 0) {
      nuevosErrores.caracteristicas = "Debe agregar al menos una competencia con su ponderación mínima.";
    } else {
      const ponderacionInvalida = caracteristicas.some((item) => {
        const num = Number(item.ponderacion);
        return (
          item.ponderacion.trim() === "" ||
          !Number.isFinite(num) ||
          num < LIMITES_PUESTO.ponderacionMin ||
          num > LIMITES_PUESTO.ponderacionMax
        );
      });
      if (ponderacionInvalida) {
        nuevosErrores.caracteristicas = "Todas las ponderaciones deben ser valores entre 0 y 10.";
      }
    }

    if (Object.keys(nuevosErrores).length > 0) {
      setErrores(nuevosErrores);
      emitirAlertaSonora();
      return;
    }

    setGuardando(true);
    try {
      const resp = await crearPuesto({
        codigo: c,
        nombre: n,
        empresa: emp,
        descripcion: d,
        caracteristicas: caracteristicas.map((item) => ({
          codigoCompetencia: item.codigoCompetencia,
          ponderacionMinima: Number(item.ponderacion),
        })),
      });
      setMensajeExito(
        resp?.mensaje ?? `El puesto ${n} se ha creado correctamente. ¿Desea cargar otro?`,
      );
    } catch (err) {
      if (err instanceof PuestoDuplicadoError) {
        setErrores((prev) => ({
          ...prev,
          ...(err.campo === "codigo" || err.campo === "ambos"
            ? { codigo: "Código ya registrado." }
            : {}),
          ...(err.campo === "nombre" || err.campo === "ambos"
            ? { nombre: "Nombre ya registrado." }
            : {}),
        }));
        setErrorDialogo(err.message);
      } else {
        setErrorDialogo(
          err instanceof ApiError
            ? err.message
            : "No se pudo crear el puesto. Intente nuevamente.",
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
              Catálogo de Puestos
            </p>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
              Dar de Alta Puesto
            </h1>
            <p className="text-xs text-slate-500">
              Complete los datos del puesto y defina las competencias con su ponderación mínima requerida.
            </p>
          </div>

          <Link href="/consultores/puestos" className={BOTON_NEUTRO}>
            <span>&larr;</span>
            <span>Volver a Puestos</span>
          </Link>
        </header>

        <form onSubmit={(e) => void guardar(e)} className="space-y-6" noValidate>
          <div className="grid gap-5 md:grid-cols-3">
            <div>
              <Etiqueta htmlFor="puesto-codigo" texto="Código" requerido />
              <input
                ref={codigoRef}
                id="puesto-codigo"
                type="text"
                autoFocus
                maxLength={LIMITES_PUESTO.codigo}
                placeholder="Ej: P010"
                value={codigo}
                onChange={(e) => {
                  setCodigo(e.target.value.toUpperCase());
                  setErrores((prev) => ({ ...prev, codigo: undefined }));
                }}
                className={`${campoConError(errores.codigo)} uppercase`}
              />
              <MensajeError texto={errores.codigo} />
            </div>

            <div>
              <Etiqueta htmlFor="puesto-nombre" texto="Nombre del puesto" requerido />
              <input
                id="puesto-nombre"
                type="text"
                maxLength={LIMITES_PUESTO.nombre}
                placeholder="Ej: DESARROLLADOR FULLSTACK"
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
              <Etiqueta htmlFor="puesto-empresa" texto="Empresa" requerido />
              <input
                id="puesto-empresa"
                type="text"
                maxLength={LIMITES_PUESTO.empresa}
                placeholder="Ej: STARK INDUSTRIES"
                value={empresa}
                onChange={(e) => {
                  setEmpresa(e.target.value.toUpperCase());
                  setErrores((prev) => ({ ...prev, empresa: undefined }));
                }}
                className={`${campoConError(errores.empresa)} uppercase`}
              />
              <MensajeError texto={errores.empresa} />
            </div>
          </div>

          <div>
            <Etiqueta htmlFor="puesto-descripcion" texto="Descripción" requerido />
            <textarea
              id="puesto-descripcion"
              maxLength={LIMITES_PUESTO.descripcion}
              placeholder="Describa las responsabilidades y el perfil del puesto..."
              value={descripcion}
              onChange={(e) => {
                setDescripcion(e.target.value.toUpperCase());
                setErrores((prev) => ({ ...prev, descripcion: undefined }));
              }}
              className={`${campoConError(errores.descripcion)} h-24 uppercase`}
            />
            <MensajeError texto={errores.descripcion} />
          </div>

          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Características del puesto <span className="text-red-500">(*)</span>
              </h2>
              <p className="text-xs text-slate-500">
                Seleccione cada competencia evaluable y asigne la ponderación mínima (0 a 10).
              </p>
            </div>

            <div className="grid items-end gap-3 md:grid-cols-12">
              <div className="md:col-span-6">
                <label htmlFor="select-comp" className="mb-1 block text-xs font-semibold text-slate-700">
                  Competencia
                </label>
                <select
                  id="select-comp"
                  disabled={cargandoCatalogo || competenciasDisponibles.length === 0}
                  value={codigoCompElegida}
                  onChange={(e) => {
                    setCodigoCompElegida(e.target.value);
                    setErrorCaracteristicaLocal(null);
                  }}
                  className={CAMPO}
                >
                  <option value="">
                    {cargandoCatalogo
                      ? "Cargando competencias..."
                      : competenciasDisponibles.length === 0
                        ? "Todas las competencias activas ya fueron agregadas"
                        : "Seleccione una competencia"}
                  </option>
                  {competenciasDisponibles.map((c) => (
                    <option key={c.codigo} value={c.codigo}>
                      {c.codigo} — {c.nombre}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-3">
                <label htmlFor="input-pond" className="mb-1 block text-xs font-semibold text-slate-700">
                  Ponderación mínima (0–10)
                </label>
                <input
                  id="input-pond"
                  type="number"
                  min={LIMITES_PUESTO.ponderacionMin}
                  max={LIMITES_PUESTO.ponderacionMax}
                  step="0.5"
                  placeholder="Ej: 7"
                  value={ponderacionInput}
                  onChange={(e) => {
                    setPonderacionInput(e.target.value);
                    setErrorCaracteristicaLocal(null);
                  }}
                  className={CAMPO}
                />
              </div>

              <div className="md:col-span-3">
                <button
                  type="button"
                  onClick={agregarCaracteristica}
                  disabled={cargandoCatalogo || competenciasDisponibles.length === 0}
                  className={`${BOTON_NEUTRO} w-full`}
                >
                  + Agregar
                </button>
              </div>
            </div>

            {errorCaracteristicaLocal && (
              <p className="text-xs font-medium text-red-600">{errorCaracteristicaLocal}</p>
            )}

            <div className="border-y border-slate-200">
              <div className="overflow-x-auto">
                <table className={TABLA}>
                  <thead>
                    <tr>
                      <th scope="col" className={CELDA_ENCABEZADO}>
                        Código
                      </th>
                      <th scope="col" className={CELDA_ENCABEZADO}>
                        Competencia
                      </th>
                      <th scope="col" className={CELDA_ENCABEZADO}>
                        Ponderación mínima (0–10)
                      </th>
                      <th scope="col" className={`${CELDA_ENCABEZADO} text-right`}>
                        Acción
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {caracteristicas.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="px-4 py-6 text-center text-xs text-slate-500">
                          Aún no agregó competencias para este puesto.
                        </td>
                      </tr>
                    ) : (
                      caracteristicas.map((item) => (
                        <tr key={item.codigoCompetencia}>
                          <td className={`${CELDA} font-mono text-xs font-semibold text-slate-900`}>
                            {item.codigoCompetencia}
                          </td>
                          <td className={`${CELDA} font-semibold text-slate-800`}>
                            {item.nombreCompetencia}
                          </td>
                          <td className={CELDA}>
                            <input
                              type="number"
                              min={LIMITES_PUESTO.ponderacionMin}
                              max={LIMITES_PUESTO.ponderacionMax}
                              step="0.5"
                              aria-label={`Ponderación mínima para ${item.nombreCompetencia}`}
                              value={item.ponderacion}
                              onChange={(e) =>
                                actualizarPonderacion(item.codigoCompetencia, e.target.value)
                              }
                              className={campoConError(undefined, "w-28")}
                            />
                          </td>
                          <td className={`${CELDA} text-right`}>
                            <button
                              type="button"
                              onClick={() => quitarCaracteristica(item.codigoCompetencia)}
                              className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-800 transition-colors hover:bg-red-100"
                            >
                              Quitar
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <MensajeError texto={errores.caracteristicas} />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-5">
            <button
              type="button"
              className={BOTON_CANCELAR}
              onClick={() => router.push("/consultores/puestos")}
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

      {mensajeExito && (
        <DialogoMensaje
          tipo="exito"
          titulo="Aceptado"
          texto={mensajeExito}
          textoCancelar="No"
          textoAceptar="Sí"
          onCancelar={() => router.push("/consultores/puestos")}
          onAceptar={reiniciar}
        />
      )}
    </div>
  );
}
