import { webkit, devices } from '@playwright/test';
const b = await webkit.launch(); const ctx = await b.newContext({ ...devices['iPhone 15'] }); const p = await ctx.newPage();
const base = 'http://localhost:5173/';
const keys = async ks => { for (const k of ks) await p.getByRole('button', { name: k, exact: true }).first().tap(); };
const listed = async txt => (await p.getByText(txt).count()) > 0;
// 1. швидко
await p.goto(base + '#/add'); await keys(['4', '1', '1']); await p.getByRole('button', { name: 'Готово' }).tap(); await p.waitForTimeout(800);
console.log('quick add:', p.url().split('#')[1], await listed('411,00 ₴'));
// 2. детально з назвою
await p.goto(base + '#/add'); await p.getByRole('tab', { name: 'Детально' }).tap(); await p.getByPlaceholder(/Наприклад/).fill('Сільпо');
await keys(['5', '2', '2']); await p.getByRole('button', { name: 'Готово' }).tap(); await p.waitForTimeout(800);
console.log('detail add:', await listed('522,00 ₴'), await listed('Сільпо'));
// 3. детально з датою минулого місяця
await p.goto(base + '#/add'); await p.getByRole('tab', { name: 'Детально' }).tap(); await p.locator('input[type=date]').fill('2026-11-15');
await keys(['6', '3', '3']); await p.getByRole('button', { name: 'Готово' }).tap(); await p.waitForTimeout(800);
console.log('past-month add:', await listed('633,00 ₴'));
// 4. сканування PDF (дата чека 31.10)
await p.goto(base + '#/scan'); await p.locator('[data-testid=receipt-file]').setInputFiles('e2e/fixtures/receipt.pdf');
await p.locator('#result-title').waitFor(); await p.getByRole('button', { name: 'Зберегти як витрату' }).tap(); await p.waitForTimeout(800);
console.log('scan add:', await listed('223,20 ₴'));
await b.close();
