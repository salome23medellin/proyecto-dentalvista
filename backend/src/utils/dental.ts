/** Estados posibles de una pieza dental. */
export const ESTADOS = ['atendido', 'en-proceso', 'pendiente'] as const;
export type EstadoPieza = (typeof ESTADOS)[number];

export const ROLES = ['dentista', 'paciente'] as const;
export type Rol = (typeof ROLES)[number];

/** Piezas permanentes válidas en notación FDI (11–18, 21–28, 31–38, 41–48). */
export const PIEZAS_VALIDAS = new Set(
  [10, 20, 30, 40].flatMap((cuadrante) => Array.from({ length: 8 }, (_, i) => cuadrante + i + 1)),
);

/** Tamaño máximo de la foto en base64 (~2 MB de imagen). */
export const MAX_FOTO_CARACTERES = 2_800_000;
