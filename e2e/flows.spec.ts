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

test('чек із PDF: позиції, сума, збереження', async ({ page }) => {
  await page.goto('#/scan');
  await page.getByTestId('receipt-file').setInputFiles('e2e/fixtures/receipt.pdf');
  await expect(page.locator('#result-title')).toHaveText(/Розпізнано 4 позиції\s*223,20/);
  // «Разом» рахується за позиціями: зміна ціни й видалення позиції одразу змінюють суму.
  await page.getByLabel('Ціна позиції 2, ₴').fill('30,50');
  await expect(page.getByRole('textbox', { name: 'Разом, ₴' })).toHaveValue('228,20');
  await page.getByRole('button', { name: 'Видалити позицію 4' }).click();
  await expect(page.getByRole('textbox', { name: 'Разом, ₴' })).toHaveValue('199,30');
  await page.getByRole('button', { name: 'Зберегти як витрату' }).click();
  await page.getByRole('link', { name: /^АТБ.*199,30/ }).click();
  await expect(page.getByText('Товари з чека · 3')).toBeVisible();
});

test('чек із фото розпізнається OCR', async ({ page }, info) => {
  test.skip(info.project.name !== 'chromium-phone', 'OCR завантажує модель з CDN — досить одного рушія');
  test.setTimeout(180_000);
  await page.goto('#/scan');
  await page.getByTestId('receipt-file').setInputFiles('e2e/fixtures/receipt.png');
  await expect(page.locator('#result-title')).toHaveText(/Розпізнано 4 позиції\s*223,20/, { timeout: 150_000 });
  await expect(page.getByLabel('Позиція 2')).toHaveValue('Хліб Український');
});

test('чек із фото з телефона: нахил, тінь, тло столу', async ({ page }, info) => {
  test.skip(info.project.name !== 'chromium-phone', 'OCR завантажує модель з CDN — досить одного рушія');
  test.setTimeout(180_000);
  await page.goto('#/scan');
  await page.getByTestId('receipt-file').setInputFiles('e2e/fixtures/receipt-photo.jpg');
  await expect(page.locator('#result-title')).toHaveText(/Розпізнано 4 позиції\s*223,20/, { timeout: 150_000 });
  await expect(page.locator('#total-hint')).toHaveCount(0); // сума позицій збігається із сумою чека
  await page.getByRole('button', { name: 'Зберегти як витрату' }).click();
  await expect(page.getByRole('link', { name: /^АТБ.*223,20/ })).toBeVisible();
});

test('нова витрата · детально: сума з поля, заклад, збереження', async ({ page }) => {
  await page.goto('#/add');
  await page.getByRole('tab', { name: 'Детально' }).click();
  await expect(page.locator('.keypad')).toHaveCount(0);
  await page.getByLabel('Сума, ₴').fill('1245.567');
  await expect(page.getByLabel('Сума, ₴')).toHaveValue('1245,56');
  await page.getByLabel('Заклад').fill('Аптека «Подорожник»');
  await page.getByRole('button', { name: 'Зберегти витрату' }).click();
  await expect(page).toHaveURL(/#\/expenses$/);
  await expect(page.getByRole('link', { name: /Аптека «Подорожник».*1 245,56/ })).toBeVisible();
});

test('автозапис через посилання з «Команд»', async ({ page }) => {
  await page.goto('#/capture?m=WOG%20АЗС%20№12&a=₴1,250.50&c=Visa%20••%204821');
  await expect(page).toHaveURL(/#\/inbox$/);
  await expect(page.getByText('4 нові записи')).toBeVisible();
  await expect(page.getByRole('button', { name: /Підтвердити: WOG АЗС №12, 1 250,50/ })).toBeVisible();
});

test('дані зберігаються після перезапуску', async ({ page }) => {
  await page.goto('#/planning/shopping');
  await page.getByText('Молоко, 2 шт').click();
  await expect(page.getByText('Куплено 3 з 7')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Куплено 3 з 7')).toBeVisible();
});

test('перевірка запису: зміна категорії знімає позначку', async ({ page }) => {
  await page.goto('#/inbox/kolos');
  await expect(page.getByText('Перевірте')).toBeVisible();
  await page.getByLabel('Категорія').selectOption('Побут');
  await expect(page.getByText('Перевірте')).toHaveCount(0);
  await page.getByLabel('Заклад').fill('Магазин біля дому');
  await page.getByRole('button', { name: 'Зберегти' }).click();
  await page.goto('#/expenses');
  await expect(page.getByRole('link', { name: /Магазин біля дому.*Побут/ })).toBeVisible();
});

test('підписка: додавання і видалення', async ({ page }) => {
  await page.goto('#/planning/subscriptions');
  await page.getByRole('link', { name: 'Додати підписку' }).click();
  await page.getByLabel('Назва').fill('Netflix');
  await page.getByLabel('Сума на місяць, ₴').fill('299');
  await page.getByRole('button', { name: 'Зберегти' }).click();
  await expect(page.getByRole('link', { name: /Netflix.*299,00/ })).toBeVisible();
  await expect(page.getByText('Усі підписки · 6')).toBeVisible();
  page.once('dialog', d => d.accept());
  await page.getByRole('link', { name: /Netflix/ }).click();
  await page.getByRole('button', { name: 'Видалити' }).click();
  await expect(page.getByText('Усі підписки · 5')).toBeVisible();
});

test('статистика: перехід до попереднього місяця', async ({ page }) => {
  await page.goto('#/stats');
  const label = page.locator('.stats-total .caption');
  const current = await label.textContent();
  await page.getByRole('button', { name: 'Попередній період' }).click();
  await expect(label).not.toHaveText(current!);
  await expect(page.getByRole('button', { name: 'Наступний період' })).toBeEnabled();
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

test('витрати: категорії чипами, підсумок і порожній стан', async ({ page }) => {
  await page.goto('#/expenses');
  await page.getByRole('radio', { name: 'Кафе' }).click();
  const rows = page.locator('.rows .row');
  await expect(rows.first()).toBeVisible();
  for (const text of await rows.allTextContents()) expect(text).toContain('Кафе');
  await expect(page.locator('.summary-total')).toContainText(`${await rows.count()} запис`);
  await page.getByLabel('Пошук за закладом або товаром').fill('немає такого');
  await expect(page.getByText('Нічого не знайдено')).toBeVisible();
  await page.getByRole('button', { name: 'Шукати за весь час' }).click();
  await expect(page.getByLabel('Період')).toHaveValue('all');
  await page.getByRole('button', { name: 'Скинути фільтри' }).click();
  await expect(page.getByRole('radio', { name: 'Усі' })).toHaveAttribute('aria-checked', 'true');
  await expect(rows.first()).toBeVisible();
});

test('покупка без чека: прикріпити чек, редагування відкривається детально', async ({ page }) => {
  await page.goto('#/expenses');
  await page.getByRole('link', { name: /Таксі/ }).click();
  await page.getByRole('link', { name: 'Прикріпити чек' }).click();
  await page.getByTestId('receipt-file').setInputFiles('e2e/fixtures/receipt.pdf');
  await page.getByRole('button', { name: 'Прикріпити до запису' }).click();
  await expect(page.getByText('Товари з чека · 4')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Прикріпити чек' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Редагувати' }).click();
  await expect(page.getByLabel('Заклад')).toHaveValue('Таксі');
  await expect(page.getByLabel('Сума, ₴')).toHaveValue('185');
});
