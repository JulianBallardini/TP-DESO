import { ApiError, apiFetch } from "@/lib/apiClient";
import type { PuestoDTO } from "@/types/puesto";

export const LIMITES_PUESTO = {
  codigo: 20,
  nombre: 100,
  descripcion: 255,
  empresa: 100,
  ponderacionMin: 0,
  ponderacionMax: 10,
} as const;

export interface CaracteristicaPuestoInput {
  codigoCompetencia: string;
  ponderacionMinima: number;
}

export interface NuevoPuestoRequest {
  codigo: string;
  nombre: string;
  descripcion: string;
  empresa: string;
  caracteristicas: CaracteristicaPuestoInput[];
}

export interface RespuestaAltaPuesto {
  mensaje: string;
}

export interface FiltrosPuesto {
  codigo?: string;
  nombre?: string;
  empresa?: string;
}

export class PuestoDuplicadoError extends Error {
  constructor(
    public campo: string,
    mensaje: string,
  ) {
    super(mensaje);
  }
}

export function buscarPuestos(filtros: FiltrosPuesto): Promise<PuestoDTO[]> {
  const params = new URLSearchParams();
  if (filtros.codigo?.trim()) params.set("codigo", filtros.codigo.trim());
  if (filtros.nombre?.trim()) params.set("nombre", filtros.nombre.trim());
  if (filtros.empresa?.trim()) params.set("empresa", filtros.empresa.trim());
  const query = params.toString();
  return apiFetch<PuestoDTO[]>(`/puestos${query ? `?${query}` : ""}`);
}

export async function crearPuesto(
  req: NuevoPuestoRequest,
): Promise<RespuestaAltaPuesto> {
  try {
    return await apiFetch<RespuestaAltaPuesto>("/puestos", {
      method: "POST",
      body: JSON.stringify(req),
    });
  } catch (err) {
    if (err instanceof ApiError && err.status === 409) {
      throw new PuestoDuplicadoError(err.body?.campo ?? "ambos", err.message);
    }
    throw err;
  }
}
