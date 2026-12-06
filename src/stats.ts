import type { Expense } from './data';
import { addDays, dayMonth, MONTHS, toDate, weekStart } from './dates';

export type Period = 'week' | 'month' | 'year';

const COLORS = ['var(--color-primary)', 'var(--color-text)', 'var(--color-text-secondary)', 'var(--color-divider)'];

export const plural = (n: number, one: string, few: string, many: string) =>
  n % 10 === 1 && n % 100 !== 11 ? one : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? few : many;

/** Межі періоду, зсунутого на `offset` назад від дати `now`. */
export function range(period: Period, offset: number, now: string) {
  const d = toDate(now);
  if (period === 'week') {
    const from = addDays(weekStart(now), -7 * offset);
    const to = addDays(from, 6);
    return { from, to, label: `${dayMonth(from)} – ${dayMonth(to)}`, slots: 7 };
  }
  if (period === 'month') {
    const m = new Date(d.getFullYear(), d.getMonth() - offset, 1, 12);
    const days = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
    const ym = `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}`;
    return { from: `${ym}-01`, to: `${ym}-${days}`, label: `${MONTHS[m.getMonth()]} ${m.getFullYear()}`, slots: days };
  }
  const y = d.getFullYear() - offset;
  return { from: `${y}-01-01`, to: `${y}-12-31`, label: String(y), slots: 12 };
}

export function compute(expenses: Expense[], period: Period, offset: number, now: string) {
  const r = range(period, offset, now);
  const list = expenses.filter(e => e.day >= r.from && e.day <= r.to);
  const total = list.reduce((s, e) => s + e.amount, 0);

  // Частки: три найбільші категорії + «Інше».
  const byCat = Object.entries(list.reduce<Record<string, number>>((a, e) => ({ ...a, [e.category]: (a[e.category] ?? 0) + e.amount }), {}))
    .sort((a, b) => b[1] - a[1]);
  const main = byCat.slice(0, byCat.length > 4 ? 3 : 4);
  const rest = byCat.slice(main.length).reduce((s, [, v]) => s + v, 0);
  const rows = rest > 0 ? [...main, ['Інше', rest] as [string, number]] : main;
  const parts = rows.map(([name, amount], i) => ({ name, amount, share: total ? Math.round((amount / total) * 100) : 0, color: COLORS[i] }));

  // Стовпчики: дні тижня / дні місяця / місяці року.
  const bars = Array<number>(r.slots).fill(0);
  for (const e of list) {
    const i = period === 'year' ? toDate(e.day).getMonth() : period === 'month' ? toDate(e.day).getDate() - 1 : Math.round((toDate(e.day).getTime() - toDate(r.from).getTime()) / 86_400_000);
    bars[i] += e.amount;
  }
  const ticks = period === 'week' ? ['Пн', 'Ср', 'Пт', 'Нд'] : period === 'month' ? ['1', '8', '15', '22', String(r.slots)] : ['Січ', 'Кві', 'Лип', 'Жов', 'Гру'];

  const byShop = Object.values(list.reduce<Record<string, { name: string; amount: number; n: number }>>((a, e) => {
    const s = a[e.merchant] ?? { name: e.merchant, amount: 0, n: 0 };
    return { ...a, [e.merchant]: { ...s, amount: s.amount + e.amount, n: s.n + 1 } };
  }, {})).sort((a, b) => b.amount - a.amount).slice(0, 3)
    .map(s => ({ ...s, count: `${s.n} ${plural(s.n, 'покупка', 'покупки', 'покупок')}` }));

  return { label: r.label, total, parts, bars, ticks, top: byShop, empty: list.length === 0 };
}
