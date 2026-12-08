/**
 * Clases de UI compartidas por todos los módulos (Paleta Lino).
 * Única fuente de verdad para inputs, botones, tablas y badges.
 */

export function campoConError(error?: string | boolean | null, ancho: string = "w-full"): string {
  return `${ancho} rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-2xs transition-colors focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:opacity-60 ${
    error
      ? "border-red-500 focus:border-red-500 focus:ring-red-500/20"
      : "border-slate-300 focus:border-blue-600 focus:ring-blue-500/20"
  }`;
}

export const CAMPO = campoConError();

const BOTON_BASE =
  "inline-flex min-w-32 items-center justify-center gap-2 rounded-xl border px-6 py-2.5 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50";

/** Acción primaria: Aceptar, Agregar, Siguiente, Finalizar, Nuevo. Tinte denim, texto oscuro. */
export const BOTON_PRINCIPAL = `${BOTON_BASE} border-blue-200 bg-blue-100 text-blue-900 hover:bg-blue-200 focus-visible:ring-blue-300`;

/** Cancelar (rojo ladrillo tintado). */
export const BOTON_CANCELAR = `${BOTON_BASE} border-red-200 bg-red-100 text-red-900 hover:bg-red-200 focus-visible:ring-red-300`;

/** Acción destructiva (Eliminar). */
export const BOTON_DESTRUCTIVO = BOTON_CANCELAR;

/** Modificar (ocre tintado). */
export const BOTON_ADVERTENCIA = `${BOTON_BASE} border-amber-200 bg-amber-100 text-amber-900 hover:bg-amber-200 focus-visible:ring-amber-300`;

/** Acción secundaria blanca con borde piedra: Volver, Menú principal, Quitar, utilidades. */
export const BOTON_NEUTRO =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-300 disabled:cursor-not-allowed disabled:opacity-50";

/** Botón Buscar de los formularios de filtros (neutro con borde). */
export const BOTON_BUSCAR =
  "inline-flex min-w-36 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 disabled:cursor-not-allowed disabled:opacity-50";

export const TABLA = "w-full min-w-max border-collapse text-left text-sm";

export const CELDA_ENCABEZADO =
  "border-b border-slate-200 px-4 py-3 text-xs font-semibold text-slate-600";

export const CELDA =
  "border-b border-slate-200 px-4 py-3 text-slate-700";
