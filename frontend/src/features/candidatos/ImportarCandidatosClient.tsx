"use client";

import { useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from "react";
import Link from "next/link";
import { DialogoMensaje } from "@/components/ui/DialogoMensaje";
import {
  BOTON_CANCELAR,
  BOTON_NEUTRO,
  BOTON_PRINCIPAL,
} from "@/components/ui/estilos";
import { emitirAlertaSonora } from "@/lib/alertaSonora";
import { ApiError } from "@/lib/apiClient";
import {
  ImportacionInvalidaError,
  importarCandidatosCSV,
  MAX_TAMANIO_CSV_BYTES,
} from "@/services/candidatoService";
import type { ResultadoImportacionDTO } from "@/types/importacion";

const COLUMNAS_CSV = [
  { nombre: "Nro candidato", detalle: "Entero positivo (clave)" },
  { nombre: "Apellido", detalle: "Texto obligatorio" },
  { nombre: "Nombre", detalle: "Texto obligatorio" },
  { nombre: "Nro documento", detalle: "Documento único entre vigentes" },
  { nombre: "Tipo documento", detalle: "DNI, LE, LC o PP" },
  { nombre: "Fecha de nacimiento", detalle: "Formato aaaa-mm-dd" },
  { nombre: "Género", detalle: "H o M" },
  { nombre: "Nacionalidad", detalle: "Texto obligatorio" },
  { nombre: "Email", detalle: "Correo electrónico válido" },
  { nombre: "Escolaridad", detalle: "Texto obligatorio" },
  { nombre: "Eliminado", detalle: "True o False" },
] as const;

const CSV_EJEMPLO = [
  "Nro candidato;Apellido;Nombre;Nro documento;Tipo documento;Fecha de nacimiento;Género;Nacionalidad;Email;Escolaridad;Eliminado",
  "1001;LOPEZ;ANDREA;30567890;DNI;1990-05-20;M;ARGENTINA;andrea.lopez@mail.com;UNIVERSITARIO;False",
  "1002;SANCHEZ;DIEGO;33445566;DNI;1988-11-02;H;ARGENTINA;diego.sanchez@mail.com;TERCIARIO;False",
  "1004;RODRIGUEZ;MARTIN;29667147;DNI;1985-07-15;H;ARGENTINA;martin.rodriguez@mail.com;UNIVERSITARIO;True",
  "2001;FERNANDEZ;SOFIA;40111222;DNI;1996-03-08;M;ARGENTINA;sofia.fernandez@mail.com;UNIVERSITARIO;False",
].join("\n");

function formatearTamanio(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function validarArchivoLocal(archivo: File): string | null {
  if (!archivo.name.toLowerCase().endsWith(".csv")) {
    return "El archivo debe tener extensión .csv.";
  }
  if (archivo.size === 0) {
    return "El archivo seleccionado está vacío.";
  }
  if (archivo.size > MAX_TAMANIO_CSV_BYTES) {
    return "El archivo supera el tamaño máximo permitido de 5 MB.";
  }
  return null;
}

export function ImportarCandidatosClient() {
  const inputRef = useRef<HTMLInputElement>(null);

  const [archivo, setArchivo] = useState<File | null>(null);
  const [arrastrando, setArrastrando] = useState(false);
  const [errorArchivo, setErrorArchivo] = useState<string | null>(null);
  const [erroresCSV, setErroresCSV] = useState<string[]>([]);
  const [errorDialogo, setErrorDialogo] = useState<string | null>(null);
  const [importando, setImportando] = useState(false);
  const [resultado, setResultado] = useState<ResultadoImportacionDTO | null>(null);
  const [mostrarExito, setMostrarExito] = useState(false);

  function seleccionarArchivo(candidato: File | null) {
    setErroresCSV([]);
    setResultado(null);
    setMostrarExito(false);

    if (!candidato) {
      setArchivo(null);
      setErrorArchivo(null);
      return;
    }

    const errorValidacion = validarArchivoLocal(candidato);
    if (errorValidacion) {
      setArchivo(null);
      setErrorArchivo(errorValidacion);
      emitirAlertaSonora();
      return;
    }

    setErrorArchivo(null);
    setArchivo(candidato);
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const seleccionado = e.target.files?.[0] ?? null;
    seleccionarArchivo(seleccionado);
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setArrastrando(false);
    const soltado = e.dataTransfer.files?.[0] ?? null;
    seleccionarArchivo(soltado);
  }

  function limpiarSeleccion() {
    setArchivo(null);
    setErrorArchivo(null);
    setErroresCSV([]);
    setResultado(null);
    setMostrarExito(false);
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  function descargarEjemplo() {
    const blob = new Blob([CSV_EJEMPLO], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "candidatos-ejemplo.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  async function handleImportar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (importando) return;

    if (!archivo) {
      setErrorArchivo("Debe seleccionar un archivo CSV para importar.");
      emitirAlertaSonora();
      return;
    }

    const errorValidacion = validarArchivoLocal(archivo);
    if (errorValidacion) {
      setErrorArchivo(errorValidacion);
      emitirAlertaSonora();
      return;
    }

    setImportando(true);
    setErrorArchivo(null);
    setErroresCSV([]);
    setResultado(null);

    try {
      const res = await importarCandidatosCSV(archivo);
      setResultado(res);
      setMostrarExito(true);
    } catch (err) {
      if (err instanceof ImportacionInvalidaError) {
        setErroresCSV(err.errores);
        emitirAlertaSonora();
      } else if (err instanceof ApiError && err.status === 413) {
        setErrorDialogo("El archivo supera el tamaño máximo permitido (5 MB) para importar.");
      } else {
        setErrorDialogo(
          err instanceof ApiError
            ? err.message
            : "No se pudo importar el archivo. Verifique que el backend esté corriendo en localhost:8080.",
        );
      }
    } finally {
      setImportando(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <section>
        <header className="mb-7 flex flex-wrap items-center justify-between gap-4 border-b-2 border-slate-900/80 pb-4">
          <div className="space-y-0.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
              Catálogo de Candidatos
            </p>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
              Importar Candidatos
            </h1>
            <p className="text-xs text-slate-500">
              Cargue un archivo CSV para dar de alta, actualizar o dar de baja lógica candidatos de forma atómica.
            </p>
          </div>

          <Link href="/" className={BOTON_NEUTRO}>
            <span>&larr;</span>
            <span>Menú principal</span>
          </Link>
        </header>

        <div className="grid gap-8 lg:grid-cols-5">
          <form onSubmit={(e) => void handleImportar(e)} className="space-y-6 lg:col-span-3" noValidate>
            <div>
              <label htmlFor="archivo-csv" className="mb-2 block text-sm font-semibold text-slate-700">
                Archivo CSV de candidatos <span className="text-red-500">(*)</span>
              </label>

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setArrastrando(true);
                }}
                onDragLeave={() => setArrastrando(false)}
                onDrop={handleDrop}
                className={`rounded-2xl border-2 border-dashed p-6 text-center transition-colors ${
                  errorArchivo
                    ? "border-red-400 bg-red-50/40"
                    : arrastrando
                      ? "border-blue-500 bg-blue-50/60"
                      : "border-slate-300 bg-white hover:border-slate-400"
                }`}
              >
                <input
                  ref={inputRef}
                  id="archivo-csv"
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleFileChange}
                  className="sr-only"
                />

                {!archivo ? (
                  <div className="space-y-3">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-blue-200 bg-blue-50 text-blue-700">
                      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                        />
                      </svg>
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-slate-800">
                        Arrastre y suelte su archivo CSV aquí
                      </p>
                      <p className="text-xs text-slate-500">
                        Separador punto y coma (<code>;</code>) · Extensión <code>.csv</code> · Máximo 5 MB
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => inputRef.current?.click()}
                      className={BOTON_NEUTRO}
                    >
                      Seleccionar archivo
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-4 text-left">
                    <div className="flex items-center gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 text-xs font-bold text-emerald-700">
                        CSV
                      </span>
                      <div>
                        <p className="text-sm font-bold text-slate-900">{archivo.name}</p>
                        <p className="text-xs text-slate-500">{formatearTamanio(archivo.size)}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => inputRef.current?.click()}
                        className={BOTON_NEUTRO}
                      >
                        Cambiar
                      </button>
                      <button
                        type="button"
                        onClick={limpiarSeleccion}
                        className="rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-200"
                      >
                        Quitar
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {errorArchivo && (
                <p className="mt-2 text-xs font-medium text-red-600">{errorArchivo}</p>
              )}
            </div>

            {erroresCSV.length > 0 && (
              <div
                role="alert"
                className="rounded-2xl border border-red-200 bg-red-50/70 p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-red-200/80 pb-3">
                  <div>
                    <h2 className="text-sm font-bold text-red-900">
                      El archivo CSV contiene errores de validación
                    </h2>
                    <p className="text-xs text-red-700">
                      La operación es todo o nada: no se aplicaron cambios en la base de datos.
                    </p>
                  </div>
                  <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-bold text-red-800">
                    {erroresCSV.length} {erroresCSV.length === 1 ? "error" : "errores"}
                  </span>
                </div>

                <ul className="mt-3 max-h-64 list-disc space-y-1.5 overflow-y-auto pl-5 text-xs leading-relaxed text-red-800">
                  {erroresCSV.map((err, idx) => (
                    <li key={`${idx}-${err}`}>{err}</li>
                  ))}
                </ul>
              </div>
            )}

            {resultado && (
              <div className="space-y-4 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-emerald-900">
                      Importación completada correctamente
                    </h2>
                    <p className="text-xs text-emerald-800">
                      Resumen de candidatos procesados en esta carga.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={limpiarSeleccion}
                    className={BOTON_NEUTRO}
                  >
                    Importar otro archivo
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-xl border border-emerald-200 bg-white p-3.5 text-center">
                    <p className="text-2xl font-extrabold text-emerald-700">
                      {resultado.cantidadCreados}
                    </p>
                    <p className="text-xs font-semibold text-slate-600">Creados</p>
                  </div>
                  <div className="rounded-xl border border-blue-200 bg-white p-3.5 text-center">
                    <p className="text-2xl font-extrabold text-blue-700">
                      {resultado.cantidadActualizados}
                    </p>
                    <p className="text-xs font-semibold text-slate-600">Actualizados</p>
                  </div>
                  <div className="rounded-xl border border-amber-200 bg-white p-3.5 text-center">
                    <p className="text-2xl font-extrabold text-amber-700">
                      {resultado.cantidadEliminados}
                    </p>
                    <p className="text-xs font-semibold text-slate-600">Eliminados</p>
                  </div>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-5">
              <Link href="/" className={BOTON_CANCELAR}>
                Cancelar
              </Link>
              <button type="submit" disabled={importando || !archivo} className={BOTON_PRINCIPAL}>
                {importando ? "Importando..." : "Importar"}
              </button>
            </div>
          </form>

          <aside className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Formato esperado</h2>
                <p className="text-xs text-slate-500">11 columnas separadas por punto y coma (;)</p>
              </div>
              <button
                type="button"
                onClick={descargarEjemplo}
                className="rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-800 transition-colors hover:bg-blue-100"
              >
                Descargar CSV de ejemplo
              </button>
            </div>

            <ol className="space-y-1.5 text-xs text-slate-700">
              {COLUMNAS_CSV.map((col, i) => (
                <li key={col.nombre} className="flex items-baseline justify-between gap-2 border-b border-slate-100/80 pb-1 last:border-b-0">
                  <span className="font-semibold text-slate-800">
                    {i + 1}. {col.nombre}
                  </span>
                  <span className="text-right text-[11px] text-slate-500">{col.detalle}</span>
                </li>
              ))}
            </ol>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-600">
              <p className="font-semibold text-slate-700">Reglas de importación:</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-4">
                <li>Nuevo y <code>Eliminado=False</code>: se crea.</li>
                <li>Existente y <code>Eliminado=False</code>: actualiza datos (o reactiva).</li>
                <li>Existente y <code>Eliminado=True</code>: baja lógica.</li>
              </ul>
            </div>
          </aside>
        </div>
      </section>

      {errorDialogo && (
        <DialogoMensaje
          tipo="error"
          titulo="Error de importación"
          texto={errorDialogo}
          onAceptar={() => setErrorDialogo(null)}
        />
      )}

      {mostrarExito && resultado && (
        <DialogoMensaje
          tipo="exito"
          titulo="Importación exitosa"
          texto="El archivo de candidatos se procesó correctamente."
          detalles={[
            `Creados: ${resultado.cantidadCreados}`,
            `Actualizados: ${resultado.cantidadActualizados}`,
            `Eliminados (baja lógica): ${resultado.cantidadEliminados}`,
          ]}
          onAceptar={() => setMostrarExito(false)}
        />
      )}
    </div>
  );
}
