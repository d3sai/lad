import { test } from '@playwright/test';

// Знімки всіх екранів у кожному браузері й розмірі — ілюстрації до звіту.
const routes = ['welcome', 'inbox', 'inbox/kolos', 'expenses', 'expenses/e1', 'add', 'scan', 'planning/subscriptions', 'planning/shopping', 'stats', 'settings'];
for (const r of routes) {
  test(`знімок ${r}`, async ({ page }, info) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`#/${r}`);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `report/screens/${info.project.name}/${r.replace('/', '-')}.png`, fullPage: true });
  });
}
