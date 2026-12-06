// Знімає екрани застосунку 393×852 і порівнює їх з еталонами Figma з папки design/
// (сторінка «9. ЛР7 · Hi-fi з входом»; прототип ЛР6 — сторінка 8 — не змінюється).
// Запуск: npm run dev (в іншому терміналі), потім node scripts/compare.mjs [url]
import { chromium } from '@playwright/test';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const base = process.argv[2] ?? 'http://localhost:5173/';
const out = 'report/compare';
mkdirSync(out, { recursive: true });

// Status bar (0–46 px) і home indicator (818+ px) намальовані тільки в Figma — їх не порівнюємо.
const TOP = 46, BOTTOM = 818;

const screens = [
  ['01-welcome', '#/welcome'],
  ['02-setup', '#/setup'],
  ['03-inbox', '#/inbox'],
  ['03a-confirmed-1', '#/inbox', p => p.getByRole('button', { name: /Підтвердити: Супермаркет/ }).click()],
  ['03v-inbox-empty', '#/inbox', p => p.getByRole('button', { name: 'Підтвердити всі' }).click()],
  ['04-review', '#/inbox/kolos'],
  ['05-expenses', '#/expenses'],
  ['06-purchase', '#/expenses/e1'],
  ['07-add', '#/add', async p => { for (const k of ['3', '5', '0', 'Кома', '0', '0']) await p.getByRole('button', { name: k, exact: true }).click(); }],
  ['08-scan', '#/scan'],
  ['09-subscriptions', '#/planning/subscriptions'],
  ['09a-reminder-off', '#/planning/subscriptions', p => p.getByRole('switch').click()],
  ['10-shopping', '#/planning/shopping'],
  ['11-stats', '#/stats'],
  ['12-settings', '#/settings'],
  ['13-account', '#/settings/account'],
];

const browser = await chromium.launch();
const rows = [];
for (const [name, hash, act] of screens) {
  // Окремий контекст (чисте сховище) і дата макета — 31 жовтня 2026 р.
  const context = await browser.newContext({ viewport: { width: 393, height: 852 }, reducedMotion: 'reduce', deviceScaleFactor: 1 });
  const page = await context.newPage();
  await page.clock.setFixedTime(new Date('2026-10-31T15:00:00'));
  await page.goto(base + hash);
  await page.addStyleTag({ content: ':root{--safe-top:46px;--safe-bottom:34px}' });
  if (act) await act(page);
  await page.mouse.move(0, 0);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(150);
  const shot = PNG.sync.read(await page.screenshot());
  writeFileSync(`${out}/${name}.png`, PNG.sync.write(shot));
  const ref = PNG.sync.read(readFileSync(`design/${name}.png`));
  const { width, height } = ref;
  const diff = new PNG({ width, height });
  const n = pixelmatch(ref.data, shot.data, diff.data, width, height, { threshold: 0.1 });
  // перерахунок лише в зоні контенту
  let inArea = 0;
  for (let y = TOP; y < BOTTOM; y++) for (let x = 0; x < width; x++) {
    const i = (y * width + x) * 4;
    if (diff.data[i] === 255 && diff.data[i + 1] === 0) inArea++;
  }
  writeFileSync(`${out}/${name}.diff.png`, PNG.sync.write(diff));
  await context.close();
  rows.push({ name, total: n, pct: ((inArea / (width * (BOTTOM - TOP))) * 100).toFixed(2) });
}
await browser.close();
console.table(rows);
writeFileSync(`${out}/summary.json`, JSON.stringify(rows, null, 2));
