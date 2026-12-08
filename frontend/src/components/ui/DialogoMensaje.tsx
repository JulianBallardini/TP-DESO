"use client";

import { useEffect, useRef } from "react";
import { BOTON_NEUTRO, BOTON_PRINCIPAL } from "@/components/ui/estilos";
import { emitirAlertaSonora } from "@/lib/alertaSonora";

export type TipoDialogo = "error" | "exito" | "info" | "advertencia";

interface DialogoMensajeProps {
  tipo: TipoDialogo;
  titulo?: string;
  texto: string;
  detalles?: string[];
  textoAceptar?: string;
  textoCancelar?: string;
  onAceptar?: () => void;
  onCancelar?: () => void;
  sinBotones?: boolean;
}

const ESTILOS: Record<
  TipoDialogo,
  {
    titulo: string;
    cabecera: string;
    iconoWrap: string;
  }
> = {
  error: {
    titulo: "Error",
    cabecera: "border-b border-red-200 bg-red-100 text-red-900",
    iconoWrap: "border-red-500/30 bg-red-50 text-red-600",
  },
  advertencia: {
    titulo: "Advertencia",
    cabecera: "border-b border-amber-200 bg-amber-100 text-amber-900",
    iconoWrap: "border-amber-500/30 bg-amber-50 text-amber-600",
  },
  exito: {
    titulo: "Aceptado",
    cabecera: "border-b border-emerald-200 bg-emerald-100 text-emerald-900",
    iconoWrap: "border-emerald-500/30 bg-emerald-50 text-emerald-600",
  },
  info: {
    titulo: "Informativo",
    cabecera: "border-b border-blue-200 bg-blue-100 text-blue-900",
    iconoWrap: "border-blue-500/30 bg-blue-50 text-blue-600",
  },
};

function IconoDialogo({ tipo }: { tipo: TipoDialogo }) {
  if (tipo === "error") {
    return (
      <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
        <circle cx="12" cy="12" r="9" />
        <line x1="12" y1="8" x2="12" y2="12.5" strokeLinecap="round" />
        <circle cx="12" cy="16" r="0.8" fill="currentColor" />
      </svg>
    );
  }
  if (tipo === "advertencia") {
    return (
      <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"
        />
      </svg>
    );
  }
  if (tipo === "exito") {
    return (
      <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
        <circle cx="12" cy="12" r="9" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M8.5 12.5l2.5 2.5 4.5-5" />
      </svg>
    );
  }
  return (
    <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
      <circle cx="12" cy="12" r="9" />
      <line x1="12" y1="11" x2="12" y2="16" strokeLinecap="round" />
      <circle cx="12" cy="8" r="0.8" fill="currentColor" />
    </svg>
  );
}

export function DialogoMensaje({
  tipo,
  titulo,
  texto,
  detalles,
  textoAceptar = "Aceptar",
  textoCancelar = "Cancelar",
  onAceptar,
  onCancelar,
  sinBotones = false,
}: DialogoMensajeProps) {
  const estilo = ESTILOS[tipo];
  const botonRef = useRef<HTMLButtonElement>(null);
  const contenedorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    botonRef.current?.focus();
    if (tipo === "error" || tipo === "advertencia") {
      emitirAlertaSonora();
    }
  }, [tipo]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        if (onCancelar) {
          onCancelar();
          return;
        }
        if (onAceptar) {
          onAceptar();
          return;
        }
      }
      if (e.key !== "Tab" || !contenedorRef.current) return;
      const focuseables = contenedorRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (focuseables.length === 0) return;
      const primero = focuseables[0];
      const ultimo = focuseables[focuseables.length - 1];
      if (e.shiftKey && document.activeElement === primero) {
        e.preventDefault();
        ultimo.focus();
      } else if (!e.shiftKey && document.activeElement === ultimo) {
        e.preventDefault();
        primero.focus();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onCancelar, onAceptar]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs animate-dialogo-in print:hidden"
      role="presentation"
    >
      <div
        ref={contenedorRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="dialogo-titulo"
        aria-describedby="dialogo-texto"
        className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl"
      >
        <h2
          id="dialogo-titulo"
          className={`px-5 py-3.5 text-center text-base font-semibold tracking-wide ${estilo.cabecera}`}
        >
          {titulo ?? estilo.titulo}
        </h2>

        <div className="flex items-center gap-4 px-6 py-6">
          <span
            aria-hidden
            className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-2 ${estilo.iconoWrap}`}
          >
            <IconoDialogo tipo={tipo} />
          </span>
          <div id="dialogo-texto" className="text-sm leading-relaxed text-slate-700">
            <p>{texto}</p>
            {detalles && detalles.length > 0 && (
              <ul className="mt-2.5 list-disc space-y-1 pl-4 text-xs text-slate-600">
                {detalles.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {!sinBotones && (onAceptar || onCancelar) && (
          <div className="flex items-center justify-center gap-3 border-t border-slate-100 bg-slate-50/70 px-6 py-4">
            {onCancelar && (
              <button type="button" onClick={onCancelar} className={BOTON_NEUTRO}>
                {textoCancelar}
              </button>
            )}
            {onAceptar && (
              <button
                ref={botonRef}
                type="button"
                onClick={onAceptar}
                className={BOTON_PRINCIPAL}
              >
                {textoAceptar}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
