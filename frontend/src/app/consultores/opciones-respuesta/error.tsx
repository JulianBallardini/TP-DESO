"use client";

import Link from "next/link";
import { BOTON_NEUTRO, BOTON_PRINCIPAL } from "@/components/ui/estilos";

export default function ErrorOpcionesRespuesta({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-xl rounded-2xl border border-red-200 bg-white p-8 text-center shadow-sm">
      <h1 className="text-lg font-bold text-slate-900">
        No se pudo cargar el módulo de opciones de respuesta
      </h1>
      <p className="mt-2 text-sm text-slate-600">
        Ocurrió un error inesperado al inicializar la gestión de opciones de respuesta.
      </p>
      <div className="mt-6 flex justify-center gap-3">
        <Link href="/" className={BOTON_NEUTRO}>
          Menú principal
        </Link>
        <button type="button" onClick={reset} className={BOTON_PRINCIPAL}>
          Reintentar
        </button>
      </div>
    </div>
  );
}
