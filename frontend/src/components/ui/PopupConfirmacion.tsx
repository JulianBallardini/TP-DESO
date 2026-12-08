"use client";

import { DialogoMensaje } from "@/components/ui/DialogoMensaje";

interface PopupConfirmacionProps {
  titulo?: string;
  mensaje: string;
  textoSi?: string;
  textoNo?: string;
  onSi: () => void;
  onNo: () => void;
}

export default function PopupConfirmacion({
  titulo = "Advertencia",
  mensaje,
  textoSi = "Aceptar",
  textoNo = "Cancelar",
  onSi,
  onNo,
}: PopupConfirmacionProps) {
  return (
    <DialogoMensaje
      tipo="advertencia"
      titulo={titulo}
      texto={mensaje}
      textoAceptar={textoSi}
      textoCancelar={textoNo}
      onAceptar={onSi}
      onCancelar={onNo}
    />
  );
}
