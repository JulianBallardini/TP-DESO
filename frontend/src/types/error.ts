export interface ErrorResponseDTO {
    status: number;
    error: string;
    mensaje: string;
    campo?: string;
    motivo?: string;
    errores?: Record<string, string> | string[]; // mapa en validación general o lista en CU 06
}
