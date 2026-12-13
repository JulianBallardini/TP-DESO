import type { Metadata } from "next";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { GestionPuestosClient } from "@/features/puestos/GestionPuestosClient";

export const metadata: Metadata = {
  title: "Gestionar Puestos | Capit@l Humano",
  description: "Consulta y alta de puestos de trabajo evaluables.",
};

export default function PuestosPage() {
  return (
    <AuthGuard rolRequerido="CONSULTOR">
      <GestionPuestosClient />
    </AuthGuard>
  );
}
