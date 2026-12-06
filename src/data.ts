// Демо-дані з макетів Figma (стор. «8. ЛР6 · Hi-fi прототип») + згенерована історія для статистики.
import { addDays, nextCharge } from './dates';
export type IconName =
  | 'shopping-cart' | 'fuel' | 'coffee' | 'pill' | 'car-taxi-front' | 'utensils' | 'tv' | 'music'
  | 'cloud' | 'dumbbell' | 'newspaper' | 'receipt-text';

export const CATEGORIES = ['Продукти', 'Кафе', 'Транспорт', 'Побут', 'Здоров’я', 'Підписки'] as const;
export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_ICON: Record<Category, IconName> = {
  Продукти: 'shopping-cart', Кафе: 'coffee', Транспорт: 'fuel', Побут: 'receipt-text', 'Здоров’я': 'pill', Підписки: 'tv',
};

export interface Item { name: string; price: number; category: Category }

export interface Expense {
  id: string;
  merchant: string;
  category: Category;
  amount: number;
  day: string; // ISO-дата
  time: string;
  icon: IconName;
  card?: string;
  items?: Item[];
}

/** Запис у «Вхідних»: оплата вже записана у витрати й чекає на перевірку. */
export interface InboxRecord {
  id: string;
  expenseId: string;
  /** Категорію визначено неточно (екран «Перевірка запису»). */
  uncertain?: boolean;
  confirmed: boolean;
}

export interface Subscription { id: string; name: string; day: number; amount: number; icon: IconName }
export interface ShoppingItem { id: string; name: string; price: number; done: boolean }

export interface Data {
  expenses: Expense[];
  inbox: InboxRecord[];
  subscriptions: Subscription[];
  shopping: ShoppingItem[];
  cards: string[];
  reminder: boolean;
  reminderDays: number;
}

const kolosItems: Item[] = [
  { name: 'Кава зернова, 1 кг', price: 589, category: 'Продукти' },
  { name: 'Сир твердий, 0,3 кг', price: 189, category: 'Продукти' },
  { name: 'Губки для посуду', price: 137, category: 'Побут' },
  { name: 'Засіб для посуду', price: 89.9, category: 'Побут' },
  { name: 'Молоко 2,5% ×2', price: 79.8, category: 'Продукти' },
  { name: 'Хліб', price: 45, category: 'Продукти' },
  { name: 'Банани, 1 кг', price: 51.5, category: 'Продукти' },
  { name: 'Серветки', price: 64.4, category: 'Побут' },
];

const CARDS = ['Visa •• 4821', 'Mastercard •• 1093'];

const SUBSCRIPTIONS: Subscription[] = [
  { id: 's1', name: 'Стрімінг «Кадр»', day: 3, amount: 249, icon: 'tv' },
  { id: 's2', name: 'Музика «Хвиля»', day: 7, amount: 149, icon: 'music' },
  { id: 's3', name: 'Хмарне сховище', day: 12, amount: 99, icon: 'cloud' },
  { id: 's4', name: 'Спортзал', day: 15, amount: 600, icon: 'dumbbell' },
  { id: 's5', name: 'Новини «Тиждень»', day: 28, amount: 49, icon: 'newspaper' },
];

const SHOPPING: ShoppingItem[] = [
  { id: 'p1', name: 'Молоко, 2 шт', price: 80, done: false },
  { id: 'p2', name: 'Хліб', price: 45, done: true },
  { id: 'p3', name: 'Яйця, 10 шт', price: 75, done: true },
  { id: 'p4', name: 'Яблука, 1 кг', price: 45, done: false },
  { id: 'p5', name: 'Куряче філе', price: 210, done: false },
  { id: 'p6', name: 'Рис', price: 60, done: false },
  { id: 'p7', name: 'Зубна паста', price: 95, done: false },
];

// Звичні покупки для історії: заклад, категорія, іконка, мінімум, максимум, «вага» (частота).
const POOL: [string, Category, IconName, number, number, number][] = [
  ['Супермаркет «Колос»', 'Продукти', 'shopping-cart', 150, 900, 5],
  ['АТБ', 'Продукти', 'shopping-cart', 80, 450, 4],
  ['Кав’ярня «Зерно»', 'Кафе', 'coffee', 60, 140, 5],
  ['АЗС «Шлях»', 'Транспорт', 'fuel', 600, 1900, 1],
  ['Таксі', 'Транспорт', 'car-taxi-front', 120, 320, 2],
  ['Ресторан «Піч»', 'Кафе', 'utensils', 450, 1400, 1],
  ['Аптека «Ромашка»', 'Здоров’я', 'pill', 90, 520, 1],
  ['Епіцентр', 'Побут', 'receipt-text', 200, 1500, 1],
];

/** Детермінований генератор випадкових чисел, щоб демо-історія була однаковою на всіх пристроях. */
function random(seed: number) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Демо-дані відносно дати `now`: три останні дні — як у макетах, раніше — згенерована історія за 4 місяці. */
export function demo(now: string): Data {
  const d = (n: number) => addDays(now, -n);
  const expenses: Expense[] = [
    { id: 'e1', merchant: 'Супермаркет «Колос»', category: 'Продукти', amount: 1245.6, day: d(0), time: '14:32', icon: 'shopping-cart', card: CARDS[0], items: kolosItems },
    { id: 'e2', merchant: 'АЗС «Шлях»', category: 'Транспорт', amount: 1850, day: d(0), time: '09:15', icon: 'fuel', card: CARDS[0] },
    { id: 'e3', merchant: 'Кав’ярня «Зерно»', category: 'Кафе', amount: 96, day: d(0), time: '08:02', icon: 'coffee', card: CARDS[1] },
    { id: 'e4', merchant: 'Аптека «Ромашка»', category: 'Здоров’я', amount: 312.4, day: d(1), time: '19:40', icon: 'pill', card: CARDS[0] },
    { id: 'e5', merchant: 'Таксі', category: 'Транспорт', amount: 185, day: d(1), time: '18:05', icon: 'car-taxi-front', card: CARDS[0] },
    { id: 'e6', merchant: 'Ресторан «Піч»', category: 'Кафе', amount: 1120, day: d(1), time: '13:10', icon: 'utensils', card: CARDS[1] },
    { id: 'e7', merchant: 'Стрімінг «Кадр»', category: 'Підписки', amount: 249, day: d(2), time: '21:30', icon: 'tv', card: CARDS[0] },
    { id: 'e8', merchant: 'Супермаркет «Колос»', category: 'Продукти', amount: 640.15, day: d(2), time: '20:15', icon: 'shopping-cart', card: CARDS[0] },
  ];
  const rnd = random(20261031);
  const weights = POOL.reduce((s, p) => s + p[5], 0);
  const pick = () => { let r = rnd() * weights; return POOL.find(p => (r -= p[5]) < 0) ?? POOL[0]; };
  let n = 0;
  for (let back = 3; back <= 120; back++) {
    const day = d(back);
    for (let k = rnd() < 0.6 ? 1 : 2; k > 0; k--) {
      const [merchant, category, icon, min, max] = pick();
      const minutes = 8 * 60 + Math.floor(rnd() * 14 * 60);
      expenses.push({
        id: `h${n++}`, merchant, category, icon, day, card: CARDS[rnd() < 0.7 ? 0 : 1],
        amount: Math.round((min + rnd() * (max - min)) * 10) / 10,
        time: `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`,
      });
    }
    for (const s of SUBSCRIPTIONS) {
      if (nextCharge(s.day, day) === day) expenses.push({ id: `h${n++}`, merchant: s.name, category: 'Підписки', icon: s.icon, day, time: '06:00', amount: s.amount, card: CARDS[0] });
    }
  }
  return {
    expenses,
    inbox: [
      { id: 'kolos', expenseId: 'e1', uncertain: true, confirmed: false },
      { id: 'shliakh', expenseId: 'e2', confirmed: false },
      { id: 'zerno', expenseId: 'e3', confirmed: false },
    ],
    subscriptions: SUBSCRIPTIONS,
    shopping: SHOPPING,
    cards: CARDS,
    reminder: true,
    reminderDays: 2,
  };
}

export const empty = (): Data => ({ expenses: [], inbox: [], subscriptions: [], shopping: [], cards: [], reminder: true, reminderDays: 2 });
