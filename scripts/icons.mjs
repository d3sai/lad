// Генерує іконки PWA (повний квадрат: iOS і maskable самі заокруглюють кути).
import { chromium } from '@playwright/test';
const b = await chromium.launch(); const p = await b.newPage();
for (const size of [180, 192, 512]) {
  await p.setViewportSize({ width: size, height: size });
  await p.setContent(`<body style="margin:0;display:grid;place-items:center;width:${size}px;height:${size}px;background:#0062cc;color:#fff;font:700 ${Math.round(size * 0.3)}px 'Segoe UI',sans-serif;letter-spacing:-0.02em">Лад</body>`);
  await p.screenshot({ path: `public/icon-${size}.png` });
}
await b.close();
