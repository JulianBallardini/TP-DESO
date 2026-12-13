import { apiFetch } from "@/lib/apiClient";
import type { ItemOpcionRespuestaDTO } from "@/types/itemOpcionRespuesta";
import type { OpcionRespuestaDTO } from "@/types/opcionRespuesta";

export const LIMITES_OPCION_RESPUESTA = {
  nombre: 100,
  descripcion: 255,
  itemDescripcion: 100,
  minItems: 2,
} as const;

export interface NuevaOpcionRespuestaRequest {
  nombre: string;
  descripcion: string;
  activo?: boolean;
  items: ItemOpcionRespuestaDTO[];
}

export interface ModificarOpcionRespuestaRequest {
  nombre?: string;
  descripcion: string;
  items: ItemOpcionRespuestaDTO[];
}

export function buscarOpcionesRespuesta(
  nombre?: string,
): Promise<OpcionRespuestaDTO[]> {
  const params = new URLSearchParams();
  if (nombre && nombre.trim()) {
    params.set("nombre", nombre.trim());
  }
  const query = params.toString();
  return apiFetch<OpcionRespuestaDTO[]>(
    `/opciones-respuesta${query ? `?${query}` : ""}`,
  );
}

export function crearOpcionRespuesta(
  req: NuevaOpcionRespuestaRequest,
): Promise<void> {
  return apiFetch<void>("/opciones-respuesta", {
    method: "POST",
    body: JSON.stringify(req),
  });
}

export function modificarOpcionRespuesta(
  id: number,
  req: ModificarOpcionRespuestaRequest,
): Promise<void> {
  return apiFetch<void>(`/opciones-respuesta/${id}`, {
    method: "PUT",
    body: JSON.stringify(req),
  });
}

export function eliminarOpcionRespuesta(id: number): Promise<void> {
  return apiFetch<void>(`/opciones-respuesta/${id}`, {
    method: "DELETE",
  });
}

export function validarOpcionRespuestaEnUso(id: number): Promise<boolean> {
  return apiFetch<boolean>(`/opciones-respuesta/${id}/en-uso`);
}
