import { describe, expect, it } from 'vitest';
import { parseReceipt } from './receipt';

const atb = `ТОВ "АТБ-МАРКЕТ"
Магазин №1024
м. Львів, вул. Наукова, 7
ПН 012345678901
Молоко Галичина 2,5% 0,9л
2 x 39,90 = 79,80 А
Хліб Український 25,50 А
Банани 1,120 x 52,00 58,24 А
Знижка -4,24
Вода Моршинська 1,5л 28,90 А
СУМА 188,20
ПДВ А 20,00% 31,37
БЕЗГОТІВКОВА 188,20
КАРТКА VISA ****4821
ЧЕК № 45812
31.10.2026 14:32:15
ФН 4000123456`;

describe('parseReceipt', () => {
  it('розбирає фіскальний чек', () => {
    const r = parseReceipt(atb);
    expect(r.merchant).toBe('Атб-Маркет');
    expect(r.total).toBe(188.2);
    expect(r.date).toBe('2026-10-31');
    expect(r.time).toBe('14:32');
    expect(r.items.map(i => [i.name, i.price])).toEqual([
      ['Молоко Галичина 2,5% 0,9л ×2', 79.8],
      ['Хліб Український', 25.5],
      ['Банани ×1,12', 54],
      ['Вода Моршинська 1,5л', 28.9],
    ]);
  });

  it('текст без чека не ламає розбір', () => {
    expect(parseReceipt('просто текст')).toMatchObject({ items: [], total: null });
  });
});
