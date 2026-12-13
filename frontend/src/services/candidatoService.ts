import { ApiError, apiFetch } from "@/lib/apiClient";
import type { ResultadoImportacionDTO } from "@/types/importacion";

export const MAX_TAMANIO_CSV_BYTES = 5 * 1024 * 1024;

export class ImportacionInvalidaError extends Error {
  constructor(
    mensaje: string,
    public errores: string[],
  ) {
    super(mensaje);
  }
}

export async function importarCandidatosCSV(
  archivo: File,
): Promise<ResultadoImportacionDTO> {
  const formData = new FormData();
  formData.append("archivo", archivo);

  try {
    return await apiFetch<ResultadoImportacionDTO>("/candidatos/importar", {
      method: "POST",
      body: formData,
    });
  } catch (err) {
    if (err instanceof ApiError && err.status === 400 && err.erroresLista.length > 0) {
      throw new ImportacionInvalidaError(err.message, err.erroresLista);
    }
    throw err;
  }
}
