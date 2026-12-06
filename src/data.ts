// Мокові дані з макетів Figma (стор. «8. ЛР6 · Hi-fi прототип»).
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

export interface InboxRecord {
  id: string;
  merchant: string;
  category: Category;
  amount: number;
  time: string;
  icon: IconName;
  card: string;
  /** Категорію визначено неточно (екран «Перевірка запису»). */
  uncertain?: boolean;
  confirmed: boolean;
}

export const TODAY = '2026-10-31';

export const inbox: InboxRecord[] = [
  { id: 'kolos', merchant: 'Супермаркет «Колос»', category: 'Продукти', amount: 1245.6, time: '14:32', icon: 'shopping-cart', card: 'Visa •• 4821', uncertain: true, confirmed: false },
  { id: 'shliakh', merchant: 'АЗС «Шлях»', category: 'Транспорт', amount: 1850, time: '09:15', icon: 'fuel', card: 'Visa •• 4821', confirmed: false },
  { id: 'zerno', merchant: 'Кав’ярня «Зерно»', category: 'Кафе', amount: 96, time: '08:02', icon: 'coffee', card: 'Mastercard •• 1093', confirmed: false },
];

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

export const expenses: Expense[] = [
  { id: 'e1', merchant: 'Супермаркет «Колос»', category: 'Продукти', amount: 1245.6, day: '2026-10-31', time: '14:32', icon: 'shopping-cart', card: 'Visa •• 4821', items: kolosItems },
  { id: 'e2', merchant: 'АЗС «Шлях»', category: 'Транспорт', amount: 1850, day: '2026-10-31', time: '09:15', icon: 'fuel', card: 'Visa •• 4821' },
  { id: 'e3', merchant: 'Кав’ярня «Зерно»', category: 'Кафе', amount: 96, day: '2026-10-31', time: '08:02', icon: 'coffee', card: 'Mastercard •• 1093' },
  { id: 'e4', merchant: 'Аптека «Ромашка»', category: 'Здоров’я', amount: 312.4, day: '2026-10-30', time: '19:40', icon: 'pill', card: 'Visa •• 4821' },
  { id: 'e5', merchant: 'Таксі', category: 'Транспорт', amount: 185, day: '2026-10-30', time: '18:05', icon: 'car-taxi-front', card: 'Visa •• 4821' },
  { id: 'e6', merchant: 'Ресторан «Піч»', category: 'Кафе', amount: 1120, day: '2026-10-30', time: '13:10', icon: 'utensils', card: 'Mastercard •• 1093' },
  { id: 'e7', merchant: 'Стрімінг «Кадр»', category: 'Підписки', amount: 249, day: '2026-10-29', time: '06:00', icon: 'tv', card: 'Visa •• 4821' },
  { id: 'e8', merchant: 'Супермаркет «Колос»', category: 'Продукти', amount: 640.15, day: '2026-10-29', time: '20:15', icon: 'shopping-cart', card: 'Visa •• 4821' },
];

export interface Subscription { id: string; name: string; date: string; amount: number; icon: IconName }

export const subscriptions: Subscription[] = [
  { id: 's1', name: 'Стрімінг «Кадр»', date: '3 листопада', amount: 249, icon: 'tv' },
  { id: 's2', name: 'Музика «Хвиля»', date: '7 листопада', amount: 149, icon: 'music' },
  { id: 's3', name: 'Хмарне сховище', date: '12 листопада', amount: 99, icon: 'cloud' },
  { id: 's4', name: 'Спортзал', date: '15 листопада', amount: 600, icon: 'dumbbell' },
  { id: 's5', name: 'Новини «Тиждень»', date: '28 листопада', amount: 49, icon: 'newspaper' },
];

export interface ShoppingItem { id: string; name: string; price: number; done: boolean }

export const shopping: ShoppingItem[] = [
  { id: 'p1', name: 'Молоко, 2 шт', price: 80, done: false },
  { id: 'p2', name: 'Хліб', price: 45, done: true },
  { id: 'p3', name: 'Яйця, 10 шт', price: 75, done: true },
  { id: 'p4', name: 'Яблука, 1 кг', price: 45, done: false },
  { id: 'p5', name: 'Куряче філе', price: 210, done: false },
  { id: 'p6', name: 'Рис', price: 60, done: false },
  { id: 'p7', name: 'Зубна паста', price: 95, done: false },
];

/** Статистика за періоди: частки категорій, щоденні суми (висоти стовпчиків), топ магазинів. */
export const stats = {
  month: {
    label: 'Жовтень 2026',
    total: 18420.5,
    parts: [
      { name: 'Продукти', share: 39, amount: 7240, color: 'var(--color-primary)' },
      { name: 'Транспорт', share: 22, amount: 4120.5, color: 'var(--color-text)' },
      { name: 'Кафе', share: 18, amount: 3310, color: 'var(--color-text-secondary)' },
      { name: 'Інше', share: 21, amount: 3750, color: 'var(--color-divider)' },
    ],
    bars: [21, 58, 34, 10, 47, 23, 60, 36, 12, 49, 25, 62, 38, 14, 51, 27, 64, 40, 16, 53, 29, 66, 42, 18, 55, 31, 68, 44, 20, 57, 33],
    ticks: ['1', '8', '15', '22', '31'],
    top: [
      { name: 'Супермаркет «Колос»', count: '12 покупок', amount: 5480.2 },
      { name: 'АЗС «Шлях»', count: '6 покупок', amount: 3900 },
      { name: 'Кав’ярня «Зерно»', count: '18 покупок', amount: 1728 },
    ],
  },
  week: {
    label: '26 жовтня – 1 листопада',
    total: 5698.15,
    parts: [
      { name: 'Продукти', share: 33, amount: 1885.75, color: 'var(--color-primary)' },
      { name: 'Транспорт', share: 36, amount: 2035, color: 'var(--color-text)' },
      { name: 'Кафе', share: 21, amount: 1216, color: 'var(--color-text-secondary)' },
      { name: 'Інше', share: 10, amount: 561.4, color: 'var(--color-divider)' },
    ],
    bars: [30, 44, 12, 52, 36, 64, 20],
    ticks: ['Пн', 'Ср', 'Пт', 'Нд'],
    top: [
      { name: 'АЗС «Шлях»', count: '2 покупки', amount: 1850 },
      { name: 'Супермаркет «Колос»', count: '3 покупки', amount: 1885.75 },
      { name: 'Ресторан «Піч»', count: '1 покупка', amount: 1120 },
    ],
  },
  year: {
    label: '2026',
    total: 176840.3,
    parts: [
      { name: 'Продукти', share: 41, amount: 72504.5, color: 'var(--color-primary)' },
      { name: 'Транспорт', share: 20, amount: 35368, color: 'var(--color-text)' },
      { name: 'Кафе', share: 16, amount: 28294.4, color: 'var(--color-text-secondary)' },
      { name: 'Інше', share: 23, amount: 40673.4, color: 'var(--color-divider)' },
    ],
    bars: [40, 46, 52, 44, 58, 61, 66, 63, 55, 68],
    ticks: ['Січ', 'Тра', 'Жов'],
    top: [
      { name: 'Супермаркет «Колос»', count: '118 покупок', amount: 52310.4 },
      { name: 'АЗС «Шлях»', count: '57 покупок', amount: 36980 },
      { name: 'Кав’ярня «Зерно»', count: '164 покупки', amount: 15744 },
    ],
  },
} as const;

export type Period = keyof typeof stats;
