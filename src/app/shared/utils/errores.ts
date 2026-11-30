import { HttpErrorResponse } from '@angular/common/http';

/** Convierte un error de la API en un mensaje legible para la persona usuaria. */
export function mensajeDeError(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) {
      return 'No se pudo conectar con el servidor. ¿Está corriendo el backend (npm run dev)?';
    }
    const cuerpo = err.error as { mensaje?: string; detalles?: { mensaje: string }[] } | null;
    const detalle = cuerpo?.detalles?.map((d) => d.mensaje).join('. ');
    return [cuerpo?.mensaje, detalle].filter(Boolean).join(': ') || 'Ocurrió un error inesperado';
  }
  return err instanceof Error ? err.message : 'Ocurrió un error inesperado';
}
