// Дати зберігаються як рядки 'YYYY-MM-DD' у місцевому часі.
const pad = (n: number) => String(n).padStart(2, '0');

export const isoDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => isoDay(new Date());
export const nowTime = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
export const toDate = (iso: string) => new Date(`${iso}T12:00:00`);
export const addDays = (iso: string, n: number) => { const d = toDate(iso); d.setDate(d.getDate() + n); return isoDay(d); };
export const daysBetween = (a: string, b: string) => Math.round((toDate(b).getTime() - toDate(a).getTime()) / 86_400_000);

export const MONTHS = ['Січень', 'Лютий', 'Березень', 'Квітень', 'Травень', 'Червень', 'Липень', 'Серпень', 'Вересень', 'Жовтень', 'Листопад', 'Грудень'];
const MONTHS_GEN = ['січня', 'лютого', 'березня', 'квітня', 'травня', 'червня', 'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня'];
const WEEKDAYS = ['Неділя', 'Понеділок', 'Вівторок', 'Середа', 'Четвер', 'Пʼятниця', 'Субота'];

/** «31 жовтня» або «31 жовтня 2026». */
export const dayMonth = (iso: string, withYear = false) => {
  const d = toDate(iso);
  return `${d.getDate()} ${MONTHS_GEN[d.getMonth()]}${withYear ? ` ${d.getFullYear()}` : ''}`;
};

/** «Сьогодні», «Учора» або день тижня. */
export const relativeDay = (iso: string, now = today()) => {
  const diff = daysBetween(iso, now);
  return diff === 0 ? 'Сьогодні' : diff === 1 ? 'Учора' : WEEKDAYS[toDate(iso).getDay()];
};

/** Найближча дата списання підписки з днем місяця `day` (не раніше `from`). */
export const nextCharge = (day: number, from = today()) => {
  const d = toDate(from);
  const lastDay = (y: number, m: number) => new Date(y, m + 1, 0).getDate();
  let y = d.getFullYear(), m = d.getMonth();
  if (Math.min(day, lastDay(y, m)) < d.getDate()) { m += 1; if (m > 11) { m = 0; y += 1; } }
  return isoDay(new Date(y, m, Math.min(day, lastDay(y, m)), 12));
};

/** Понеділок тижня, у якому лежить дата. */
export const weekStart = (iso: string) => addDays(iso, -((toDate(iso).getDay() + 6) % 7));
