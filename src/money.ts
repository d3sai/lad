const NB = ' ';
const group = (int: string) => int.replace(/\B(?=(\d{3})+(?!\d))/g, NB);

/** 1245.6 → "1 245,60 ₴" (нерозривні пробіли, як у макеті). */
export function formatUAH(n: number): string {
  const [int, dec] = Math.abs(n).toFixed(2).split('.');
  return `${n < 0 ? '−' : ''}${group(int)},${dec}${NB}₴`;
}

/** Обробляє натискання клавіші цифрової клавіатури екрана «Нова витрата». */
export function applyKey(value: string, key: string): string {
  if (key === '⌫') return value.slice(0, -1);
  if (key === ',') return value.includes(',') ? value : (value || '0') + ',';
  if (!/^\d$/.test(key)) return value;
  const [int, dec] = value.split(',');
  if (dec !== undefined) return dec.length >= 2 ? value : value + key;
  if (int === '0') return key;
  return int.length >= 7 ? value : value + key;
}

export const parseAmount = (value: string): number => Number(value.replace(',', '.')) || 0;

/** Показує введене значення з групуванням тисяч: "1245,6" → "1 245,6". */
export function displayAmount(value: string): string {
  const [int, dec] = value.split(',');
  return group(int || '0') + (dec !== undefined ? ',' + dec : '');
}

/** Сума з довільного тексту («₴1,245.60», «1 245,60 ₴», «96»): останній роздільник з 1–2 цифрами після нього — десятковий. */
export function parseLoose(text: string) {
  const s = text.replace(/[^\d.,-]/g, '');
  const m = s.match(/^(-?[\d.,]*?)[.,](\d{1,2})$/);
  const n = m ? Number(`${m[1].replace(/[.,]/g, '')}.${m[2]}`) : Number(s.replace(/[.,]/g, ''));
  return Number.isFinite(n) ? Math.abs(n) : 0;
}
