import type { Metadata } from "next";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { ImportarCandidatosClient } from "@/features/candidatos/ImportarCandidatosClient";

export const metadata: Metadata = {
  title: "Importar Candidatos | Capit@l Humano",
  description: "Importación masiva de candidatos desde archivo CSV.",
};

export default function ImportarCandidatosPage() {
  return (
    <AuthGuard rolRequerido="CONSULTOR">
      <ImportarCandidatosClient />
    </AuthGuard>
  );
}
