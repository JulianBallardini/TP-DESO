"use client";

import { DialogoMensaje } from "@/components/ui/DialogoMensaje";

interface PopupErrorProps {
  mensaje: string;
  detalles?: string[];
  titulo?: string;
  textoBoton?: string;
  lateral?: boolean;
  onCerrar: () => void;
}

export default function PopupError({
  mensaje,
  detalles,
  titulo = "Error",
  textoBoton = "Aceptar",
  onCerrar,
}: PopupErrorProps) {
  return (
    <DialogoMensaje
      tipo="error"
      titulo={titulo}
      texto={mensaje}
      detalles={detalles}
      textoAceptar={textoBoton}
      onAceptar={onCerrar}
    />
  );
}
