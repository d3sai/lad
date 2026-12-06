// Генерує тестовий чек: фото (PNG) і PDF з текстовим шаром.
import { chromium } from '@playwright/test';
import { fileURLToPath } from 'node:url';
const dir = fileURLToPath(new URL('.', import.meta.url));
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 470, height: 560 }, deviceScaleFactor: 2 });
await p.goto('file://' + dir + 'receipt.html');
await p.screenshot({ path: dir + 'receipt.png', fullPage: true });
await p.pdf({ path: dir + 'receipt.pdf', width: '470px', height: '560px' });
await b.close();
