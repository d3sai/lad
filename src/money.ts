const NB = ' ';
const group = (int: string) => int.replace(/\B(?=(\d{3})+(?!\d))/g, NB);

export function formatUAH(n: number): string {
  const [int, dec] = Math.abs(n).toFixed(2).split('.');
  return `${n < 0 ? '−' : ''}${group(int)},${dec}${NB}₴`;
}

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

export function displayAmount(value: string): string {
  const [int, dec] = value.split(',');
  return group(int || '0') + (dec !== undefined ? ',' + dec : '');
}

export function parseLoose(text: string) {
  const s = text.replace(/[^\d.,-]/g, '');
  const m = s.match(/^(-?[\d.,]*?)[.,](\d{1,2})$/);
  const n = m ? Number(`${m[1].replace(/[.,]/g, '')}.${m[2]}`) : Number(s.replace(/[.,]/g, ''));
  return Number.isFinite(n) ? Math.abs(n) : 0;
}
