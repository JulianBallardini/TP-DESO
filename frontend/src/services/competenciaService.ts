import { ApiError, apiFetch } from "@/lib/apiClient";
import type { CompetenciaDTO } from "@/types/competencia";

export const LIMITES_COMPETENCIA = {
  codigo: 20,
  nombre: 100,
  descripcion: 255,
} as const;

export interface NuevaCompetenciaRequest {
  codigo: string;
  nombre: string;
  descripcion: string;
}

export class CompetenciaDuplicadaError extends Error {
  constructor(
    public campo: string,
    mensaje: string,
  ) {
    super(mensaje);
  }
}

export function buscarCompetencias(nombre?: string): Promise<CompetenciaDTO[]> {
  const params = new URLSearchParams();
  if (nombre && nombre.trim()) {
    params.set("nombre", nombre.trim());
  }
  const query = params.toString();
  return apiFetch<CompetenciaDTO[]>(`/competencias${query ? `?${query}` : ""}`);
}

export async function crearCompetencia(
  req: NuevaCompetenciaRequest,
): Promise<CompetenciaDTO> {
  try {
    return await apiFetch<CompetenciaDTO>("/competencias", {
      method: "POST",
      body: JSON.stringify(req),
    });
  } catch (err) {
    if (err instanceof ApiError && err.status === 409) {
      throw new CompetenciaDuplicadaError(
        err.body?.campo ?? "nombre",
        err.message,
      );
    }
    throw err;
  }
}
