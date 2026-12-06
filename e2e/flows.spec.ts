import { expect, test } from '@playwright/test';

// Сценарії користувача з ЛР3–ЛР6.
test('перший запуск: вітання → налаштування → вхідні', async ({ page }) => {
  await page.goto('./');
  await expect(page).toHaveURL(/#\/welcome$/);
  await page.getByRole('link', { name: 'Почати' }).click();
  await page.getByRole('button', { name: 'Перевірити тестовою оплатою' }).click();
  await expect(page.getByRole('heading', { name: 'Вхідні' })).toBeVisible();
  await expect(page.getByText('4 нові записи')).toBeVisible();
  await page.goto('./');
  await expect(page).toHaveURL(/#\/inbox$/);
});

test('підтвердження записів до порожнього стану', async ({ page }) => {
  await page.goto('#/inbox');
  await page.getByRole('button', { name: /Підтвердити: Супермаркет/ }).click();
  await expect(page.getByText('✓ Підтверджено')).toBeVisible();
  await expect(page.getByText('2 нові записи')).toBeVisible();
  await page.getByRole('button', { name: 'Підтвердити всі' }).click();
  await expect(page.getByRole('heading', { name: 'Усі записи перевірено' })).toBeVisible();
});

test('виправлення запису через екран перевірки', async ({ page }) => {
  await page.goto('#/inbox');
  await page.getByRole('link', { name: 'Виправити' }).first().click();
  await expect(page.getByText('Перевірте')).toBeVisible();
  await page.getByRole('button', { name: 'Зберегти' }).click();
  await expect(page.getByText('2 нові записи')).toBeVisible();
});

test('додавання витрати вручну', async ({ page }) => {
  await page.goto('#/inbox');
  await page.getByRole('link', { name: 'Додати витрату' }).click();
  const done = page.getByRole('button', { name: 'Готово' });
  await expect(done).toBeDisabled();
  for (const k of ['1', '2', '0', 'Кома', '5']) await page.getByRole('button', { name: k, exact: true }).click();
  await expect(page.locator('output')).toHaveText('120,5 ₴');
  await page.getByRole('radio', { name: 'Кафе' }).click();
  await done.click();
  await expect(page).toHaveURL(/#\/expenses$/);
  await expect(page.getByRole('status').filter({ hasText: 'Витрату збережено' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Ручний запис/ })).toBeVisible();
});

test('деталі покупки, пошук і фільтр', async ({ page }) => {
  await page.goto('#/expenses');
  await page.getByRole('searchbox').fill('аптека');
  await expect(page.getByRole('link', { name: /Аптека/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /Таксі/ })).toHaveCount(0);
  await page.getByRole('searchbox').fill('');
  await page.getByRole('link', { name: /Супермаркет «Колос».*1 245,60/ }).click();
  await page.getByRole('button', { name: /Показати всі 8 позицій/ }).click();
  await expect(page.locator('.line')).toHaveCount(8);
});

test('сканування чека створює витрату', async ({ page }) => {
  await page.goto('#/scan');
  await page.getByRole('button', { name: 'Зберегти як витрату' }).click();
  await expect(page.getByRole('link', { name: /Чек · 4 позиції/ })).toBeVisible();
});

test('нагадування про підписки і список покупок', async ({ page }) => {
  await page.goto('#/planning/subscriptions');
  const sw = page.getByRole('switch', { name: 'Нагадувати про списання' });
  await expect(sw).toHaveAttribute('aria-checked', 'true');
  await sw.click();
  await expect(sw).toHaveAttribute('aria-checked', 'false');
  await expect(page.getByRole('combobox')).toBeDisabled();
  await page.getByRole('tab', { name: 'Список покупок' }).click();
  await page.getByText('Молоко, 2 шт').click();
  await expect(page.getByText('Куплено 3 з 7')).toBeVisible();
  await page.getByRole('button', { name: 'Додати позицію' }).click();
  await page.getByLabel('Назва позиції').fill('Сир');
  await page.getByLabel('Орієнтовна ціна, ₴').fill('120');
  await page.getByRole('button', { name: 'Додати', exact: true }).click();
  await expect(page.getByText('Куплено 3 з 8')).toBeVisible();
});

test('статистика перемикає період', async ({ page }) => {
  await page.goto('#/stats');
  await page.getByRole('tab', { name: 'Тиждень' }).click();
  await expect(page.getByRole('tab', { name: 'Тиждень' })).toHaveAttribute('aria-selected', 'true');
});

test('навігація з клавіатури має видимий фокус', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'Safari за замовчуванням не переводить фокус клавішею Tab на посилання');
  await page.goto('#/inbox');
  await page.keyboard.press('Tab');
  const outline = await page.evaluate(() => getComputedStyle(document.activeElement!).outlineStyle);
  expect(outline).not.toBe('none');
});
