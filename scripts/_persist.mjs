import { chromium, webkit } from '@playwright/test';
for (const engine of [webkit, chromium]) {
  const b = await engine.launch(); const ctx = await b.newContext({ viewport: { width: 393, height: 852 } }); const p = await ctx.newPage();
  const base = 'https://d3sai.github.io/lad/';
  await p.goto(base + '#/add');
  for (const k of ['7', '7', '7']) await p.getByRole('button', { name: k, exact: true }).first().click();
  await p.getByRole('button', { name: 'Готово' }).click();
  await p.waitForTimeout(500);
  const before = await p.evaluate(() => JSON.parse(localStorage.getItem('lad:data:v1') || '{}').expenses?.length);
  await p.reload(); await p.waitForTimeout(1500);
  await p.goto(base + '#/expenses'); await p.waitForTimeout(800);
  const has = await p.getByText('777,00 ₴').count();
  // новий «запуск»: нова вкладка в тому ж профілі
  const p2 = await ctx.newPage(); await p2.goto(base + '#/expenses'); await p2.waitForTimeout(1500);
  console.log(engine.name(), 'saved records:', before, '| after reload row:', has, '| new tab row:', await p2.getByText('777,00 ₴').count(),
    '| SW:', await p.evaluate(async () => !!navigator.serviceWorker?.controller));
  await b.close();
}
