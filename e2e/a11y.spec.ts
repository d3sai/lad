import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const routes = ['welcome', 'setup', 'inbox', 'inbox/kolos', 'expenses', 'expenses/e1', 'add', 'scan', 'planning/subscriptions', 'planning/subscriptions/s1',
  'planning/shopping', 'stats', 'settings', 'settings/cards', 'settings/categories', 'settings/currency', 'settings/notifications', 'settings/data'];

// Автоматична перевірка WCAG 2.1 A/AA (axe-core) для кожного екрана.
for (const r of routes) {
  test(`WCAG 2.1 AA: ${r}`, async ({ page }, info) => {
    test.skip(!info.project.name.startsWith('chromium'), 'axe достатньо прогнати в одному рушії');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`#/${r}`);
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    expect(violations.map(v => `${v.id}: ${v.nodes.map(n => n.target.join(' ')).join(', ')}`)).toEqual([]);
  });
}

test('цілі натискання не менші за 44 px', async ({ page }, info) => {
  test.skip(info.project.name !== 'chromium-phone');
  const small: string[] = [];
  for (const r of routes) {
    await page.goto(`#/${r}`);
    small.push(...await page.$$eval('button, a, select, input:not([type=checkbox]), label.check-row', els => els
      // Сегменти й поле пошуку за макетом мають висоту 40 px (як у iOS), решта — щонайменше 44 px.
      .filter(e => { const b = e.getBoundingClientRect(); const h = (e.closest('.segmented, .search') ?? e).getBoundingClientRect().height; return b.width > 0 && (h < 40 || (h < 44 && !e.closest('.segmented, .search')) || b.width < 44); })
      .map(e => `${location.hash} ${e.className || e.tagName} ${Math.round(e.getBoundingClientRect().width)}×${Math.round(e.getBoundingClientRect().height)}`)));
  }
  expect(small).toEqual([]);
});
