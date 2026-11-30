const MESES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

/** Convierte `YYYY-MM-DD` en fecha local (sin desfase por zona horaria). */
function aFecha(iso: string): Date {
  const [a, m, d] = iso.split('-').map(Number);
  return new Date(a, m - 1, d);
}

/** `2026-09-12` → `12/09/2026` */
export function fechaNumerica(iso: string): string {
  const [a, m, d] = iso.split('-');
  return `${d}/${m}/${a}`;
}

/** `2026-09-12` → `12 SEP` */
export function fechaCorta(iso: string): string {
  const f = aFecha(iso);
  return `${String(f.getDate()).padStart(2, '0')} ${MESES[f.getMonth()].slice(0, 3).toUpperCase()}`;
}

/** `2026-09-25` → `Viernes 25 de septiembre` */
export function fechaLarga(iso: string): string {
  const f = aFecha(iso);
  const dia = DIAS[f.getDay()];
  return `${dia[0].toUpperCase()}${dia.slice(1)} ${f.getDate()} de ${MESES[f.getMonth()]}`;
}
