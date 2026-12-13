import type { Metadata } from "next";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { GestionOpcionesRespuestaClient } from "@/features/opciones-respuesta/GestionOpcionesRespuestaClient";

export const metadata: Metadata = {
  title: "Gestionar Opciones de Respuesta | Capit@l Humano",
  description: "Consulta, modificación y baja de escalas de opciones de respuesta.",
};

export default function OpcionesRespuestaPage() {
  return (
    <AuthGuard rolRequerido="CONSULTOR">
      <GestionOpcionesRespuestaClient />
    </AuthGuard>
  );
}
