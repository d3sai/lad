import type { Category, IconName } from './data';

/** Правила автоматичної категоризації: фрагмент назви закладу → категорія та іконка. */
export const RULES: { words: string[]; category: Category; icon: IconName }[] = [
  { words: ['супермаркет', 'атб', 'сільпо', 'novus', 'фора', 'ашан', 'auchan', 'metro', 'varus', 'колос', 'маркет', 'market', 'продукт'], category: 'Продукти', icon: 'shopping-cart' },
  { words: ['азс', 'wog', 'okko', 'окко', 'socar', 'upg', 'укрнафта', 'шлях'], category: 'Транспорт', icon: 'fuel' },
  { words: ['таксі', 'taxi', 'uber', 'bolt', 'uklon', 'уклон'], category: 'Транспорт', icon: 'car-taxi-front' },
  { words: ['кав', 'coffee', 'кафе', 'cafe', 'aroma', 'зерно'], category: 'Кафе', icon: 'coffee' },
  { words: ['ресторан', 'піц', 'pizza', 'mcdonald', 'kfc', 'пузата', 'піч'], category: 'Кафе', icon: 'utensils' },
  { words: ['аптека', 'apteka', 'pharm', 'клініка', 'ромашка'], category: 'Здоров’я', icon: 'pill' },
  { words: ['netflix', 'spotify', 'youtube', 'apple.com', 'megogo', 'sweet.tv', 'стрімінг', 'кадр'], category: 'Підписки', icon: 'tv' },
  { words: ['епіцентр', 'eva', 'prostor', 'watsons', 'jysk', 'rozetka', 'розетка'], category: 'Побут', icon: 'receipt-text' },
];

export const RULES_COUNT = RULES.reduce((s, r) => s + r.words.length, 0);

/** Категорія за назвою закладу; `sure: false`, якщо жодне правило не спрацювало. */
export function guess(merchant: string): { category: Category; icon: IconName; sure: boolean } {
  const m = merchant.toLowerCase();
  const rule = RULES.find(r => r.words.some(w => m.includes(w)));
  return rule ? { category: rule.category, icon: rule.icon, sure: true } : { category: 'Продукти', icon: 'shopping-cart', sure: false };
}
