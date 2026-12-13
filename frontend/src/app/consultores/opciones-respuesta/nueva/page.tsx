import type { Metadata } from "next";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { AltaOpcionRespuestaClient } from "@/features/opciones-respuesta/AltaOpcionRespuestaClient";

export const metadata: Metadata = {
  title: "Dar de Alta Opción de Respuesta | Capit@l Humano",
  description: "Alta de nueva escala de opciones de respuesta con ítems ordenados.",
};

export default function NuevaOpcionRespuestaPage() {
  return (
    <AuthGuard rolRequerido="CONSULTOR">
      <AltaOpcionRespuestaClient />
    </AuthGuard>
  );
}
