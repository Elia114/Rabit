/** Todo importe viaja como entero en céntimos de sol para evitar errores de redondeo. */
export type Cents = number;

export function formatPEN(cents: Cents): string {
  if (!Number.isInteger(cents)) throw new RangeError('El importe debe ser un entero en céntimos');
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  // Sin Intl: Hermes y Node formatean es-PE de forma distinta.
  const soles = String(Math.floor(abs / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${sign}S/ ${soles}.${String(abs % 100).padStart(2, '0')}`;
}
