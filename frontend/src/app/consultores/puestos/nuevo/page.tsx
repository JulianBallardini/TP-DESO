import type { Metadata } from "next";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { AltaPuestoClient } from "@/features/puestos/AltaPuestoClient";

export const metadata: Metadata = {
  title: "Dar de Alta Puesto | Capit@l Humano",
  description: "Registro de nuevo puesto de trabajo con competencias y ponderaciones mínimas.",
};

export default function NuevoPuestoPage() {
  return (
    <AuthGuard rolRequerido="CONSULTOR">
      <AltaPuestoClient />
    </AuthGuard>
  );
}
