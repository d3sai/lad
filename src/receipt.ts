// Розпізнавання чеків: текст із PDF (pdf.js) або OCR фото (Tesseract.js, українська + англійська),
// далі розбір тексту фіскального чека на позиції, суму, заклад і дату.
import type { Item } from './data';

export interface Receipt { merchant: string; items: Item[]; total: number | null; date?: string; time?: string }

type Progress = (stage: string, value: number) => void;

/* ---------- Розбір тексту ---------- */

// Ціна в кінці рядка; після неї можуть бути «грн»/«₴», літера ставки ПДВ і шум із краю фото («610.00 грн», «562.00 A», «120.00.»).
const PRICE_END = /(-?\d{1,6}[.,]\s?\d{2})[.,;:]?\s*(?:грн\.?|rp[hн]\.?|uah|₴)?\s*[А-ЯA-Z*#]?(?:\s+\S{1,2})?\s*$/iu;
// Кількість × ціна: «2 x 39,90», «2. X 281.00 =».
const QTY = /(?:^|\s)(\d+(?:[.,]\d+)?)\.?\s*[xх×*]\s*(\d{1,6}[.,]\d{2})/i;
// Рядок лише з кількістю й ціною над назвою товару: «2. X 281.00 =» (OCR інколи читає «X» як «%»).
const QTY_LINE = /^(\d+(?:[.,]\d+)?)\.?\s*[xх×*%]\s*(\d{1,6}[.,]\d{2})\s*=?$/i;
// Рядок таблиці «Назва  К-сть  Ціна  Сума»: перед сумою — кількість і ціна.
const TABLE = /^(.*\p{L}.*?)\s+(\d{1,3}(?:[.,]\d{1,3})?)\s+(\d{1,6}[.,]\d{2})[.,]*(?:\s+\S{1,2})?$/u;
// \b у JS не працює з кирилицею, тому межі слів — через (?<!\p{L}) і (?!\p{L}). «Суна», «Супа», «РА3ОМ» — часті помилки OCR.
const TOTAL = /(?<!\p{L})(с[ут][мнп]м?а|до\s*сплати|ра[з3]ом|всього|усього|итого|total)(?!\p{L})/iu;
const SERVICE = /(пдв|пдфо|акциз|готівк|езгот|картк|решта|отримано|касир|термінал|rrn|auth|visa|mastercard|платіжн|еквайр|номер|фіскальн|прро|дякуємо|тел[.:]|www|http|(?<!\p{L})(чек|фн|зн|пн|ід|ін|код)(?!\p{L}))/iu;
const LEGAL = /(?<!\p{L})(тов|фоп|пп|ат|прат)(?!\p{L})\.?/giu;
const DISCOUNT = /(знижк|скидк|discount)/i;
const ADDRESS = /(^|\s)(м\.|вул\.?|просп|пр-т|бульв|пл\.|буд\.|обл\.|район|смт|с\.)\s/i;

const num = (s: string) => Number(s.replace(/\s/g, '').replace(',', '.'));
const titleCase = (s: string) => (s === s.toUpperCase() ? s.toLowerCase().replace(/(^|[\s«"-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase()) : s);
const round = (n: number) => Math.round(n * 100) / 100;

// Латинські літери, схожі на кириличні: OCR плутає їх у словах на зразок «Cup» замість «Сир».
const LOOKALIKE: Record<string, string> = {
  A: 'А', B: 'В', C: 'С', E: 'Е', H: 'Н', I: 'І', K: 'К', M: 'М', O: 'О', P: 'Р', T: 'Т', X: 'Х', Y: 'У',
  a: 'а', c: 'с', e: 'е', i: 'і', k: 'к', m: 'м', o: 'о', p: 'р', x: 'х', y: 'у', u: 'и', n: 'п',
};
const lookalike = (s: string) => s.replace(/(?<!\p{L})[A-Za-z]{2,}(?!\p{L})/gu, w => ([...w].every(ch => LOOKALIKE[ch]) ? [...w].map(ch => LOOKALIKE[ch]).join('') : w));

/** «С0ус», «МакДональд3»: OCR плутає «о» з нулем, «з» — з трійкою, коли вони стоять у слові поруч із літерами. */
const digitsInWords = (s: string) => s
  .replace(/(?<=\p{L})0|0(?=\p{L})/gu, (_, i: number) => (/\p{Lu}/u.test(s[i - 1] ?? s[i + 1] ?? '') && !/\p{Ll}/u.test(s[i + 1] ?? '') ? 'О' : 'о'))
  .replace(/(?<=\p{Script=Cyrillic})3(?!\d)|(?<!\d)3(?=\p{Script=Cyrillic})/gu, 'з');

function cleanName(s: string, cyrillic: boolean) {
  let name = s.replace(QTY, '').replace(/_/g, ' ').replace(/^\d{4,}\s+/, '')
    .replace(/^\S{1,2}["'“”]\s+/u, '') // «о" Оплата…» — шум із лапкою перед назвою
    .replace(/^[1lI]\s+(?=\p{Ll})/u, '') // край чека, прочитаний як «1»
    .replace(/^(?:[\p{L}\d]|[ЇїІі]{2}|\p{Lu}\.)\s+(?=\p{Lu}\p{Ll})/u, '') // «літера» з краю фото перед назвою: «I Сир…», «Її Хліб…», «П. Сир…»
    .replace(/^[^\p{L}\d]+|[^\p{L}\d%)»”"]+$/gu, '') // шум OCR на краях назви: «-.», «~», «=», «/»
    .replace(/\s{2,}/g, ' ').trim();
  if ((name.match(/"/g)?.length ?? 0) % 2) name = name.replace(/\s*"\s*$|^\s*"\s*/g, '').trim(); // непарна лапка — шум
  // Латиниця в рядку з кириличними словами — помилка OCR: «БІГ MAK МЕНЮ».
  if (cyrillic || /\p{Script=Cyrillic}{2,}/u.test(name)) name = digitsInWords(lookalike(name));
  name = name.replace(/(?<=\p{Ll})[А-ЯІЇЄҐ]+/gu, m => m.toLowerCase()); // «кислосолодКий»
  if (name.replace(/[^\p{L}]/gu, '').length >= 4) name = titleCase(name); // «БІГ МАК МЕНЮ» → «Біг Мак Меню»
  return name.charAt(0).toUpperCase() + name.slice(1);
}

/** Кількість × ціна надійніші за одне число: OCR часто плутає першу цифру суми («19,80» замість «79,80»). */
function withQty(name: string, value: number, q: string, unit: string) {
  const calc = round(num(q) * num(unit));
  const price = calc > 0 && Math.abs(calc - value) > 0.011 ? calc : value;
  if (num(q) === 1) return { name, price };
  const qq = q.replace('.', ',');
  return { name: `${name} ×${qq.includes(',') ? qq.replace(/0+$/, '').replace(/,$/, '') : qq}`, price };
}

// Відомі мережі: стилізовані шапки чеків OCR читає з помилками («МакДонильд3») — виправляємо за схожістю.
const CHAINS: [string, string[]][] = [
  ['McDonald’s', ['макдональдз', 'mcdonalds']], ['KFC', ['kfc']], ['Пузата Хата', ['пузатахата']],
  ['АТБ', ['атбмаркет']], ['Сільпо', ['сільпо', 'silpo']], ['Novus', ['новус', 'novus']], ['Фора', ['фора']],
  ['Ашан', ['ашан', 'auchan']], ['Metro', ['metro']], ['Varus', ['варус', 'varus']], ['Rukavychka', ['рукавичка']],
  ['WOG', ['wog']], ['OKKO', ['окко', 'okko']], ['SOCAR', ['socar', 'сокар']],
  ['Епіцентр', ['епіцентр']], ['EVA', ['eva']], ['Prostor', ['простор', 'prostor']], ['Watsons', ['watsons']],
  ['Аптека АНЦ', ['аптекаанц']], ['Аптека Доброго Дня', ['аптекадоброгодня']], ['Подорожник', ['подорожник']],
  ['Comfy', ['comfy', 'комфі']], ['Фокстрот', ['фокстрот']], ['Rozetka', ['rozetka', 'розетка']], ['Aroma Kava', ['аромакава', 'aromakava']],
];
const norm = (s: string) => lookalike(s.toLowerCase()).toLowerCase().replace(/[^\p{L}]/gu, '');
function distance(a: string, b: string) {
  const d = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = d[0];
    d[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = d[j];
      d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return d[b.length];
}
/** Шукає відому мережу в шапці чека: будь-який фрагмент рядка, схожий на назву (у довгих назвах — до ~30 % помилкових літер). */
export function findChain(text: string) {
  const head = text.split(/\r?\n/).slice(0, 10).map(l => l.split(/\s+/).map(norm).filter(Boolean));
  for (const [name, aliases] of CHAINS) {
    for (const alias of aliases) {
      const limit = alias.length < 5 ? 0 : alias.length < 8 ? 1 : Math.floor(alias.length / 3.5);
      for (const words of head) {
        for (let i = 0; i < words.length; i++) {
          let joined = '';
          for (let j = i; j < words.length && joined.length < alias.length + 3; j++) {
            joined += words[j];
            const part = joined.slice(0, alias.length + 1);
            if (Math.abs(part.length - alias.length) <= limit && distance(part.slice(0, alias.length), alias) <= limit) return name;
          }
        }
      }
    }
  }
  return '';
}

function findMerchant(lines: string[]) {
  const head = lines.slice(0, 6).filter(l => /\p{L}{3,}/u.test(l) && !ADDRESS.test(l) && !SERVICE.test(l) && !PRICE_END.test(l));
  const legal = head.find(l => /[«"“]/.test(l) || l.search(LEGAL) >= 0) ?? head[0];
  if (!legal) return '';
  const quoted = legal.match(/[«"“]([^»"”]+)[»"”]?/);
  const name = quoted ? quoted[1] : legal.replace(LEGAL, '');
  return digitsInWords(titleCase(name.trim()));
}

export function parseReceipt(text: string): Receipt {
  // Край чека на фото OCR часто читає як «|», «!» чи «[» на початку й у кінці рядка.
  const lines = text.split(/\r?\n/).map(l => l.replace(/\s+/g, ' ').replace(/^[\s|!¦[\]{}]+|[\s|!¦[\]{}]+$/g, '').trim()).filter(Boolean);
  const cyrillic = (text.match(/\p{Script=Cyrillic}/gu)?.length ?? 0) > (text.match(/[A-Za-z]/g)?.length ?? 0);
  const items: Item[] = [];
  let total: number | null = null;
  let pending = '';
  let pendingQty: RegExpMatchArray | null = null; // «2. X 281.00 =» над назвою товару
  let prevItem = false; // попередній рядок дав позицію
  const lost: { at: number; name: string; price: number }[] = []; // «Кабель USB-C 1 12000 12000» — OCR загубив крапку в цінах

  for (const line of lines) {
    const wasItem = prevItem;
    prevItem = false;
    const price = line.match(PRICE_END);
    const words = `${line} ${lookalike(line)}`; // «CYMA» — це «СУМА», прочитана латиницею
    if (TOTAL.test(words) && price && !/пдв/i.test(words)) { total = Math.abs(num(price[1])); break; }
    if (!price) {
      const noDot = line.match(/^(.*\p{L}.*?)\s+(\d{1,3})\s+(\d{3,7})\s+(\d{3,7})$/u);
      if (noDot && Number(noDot[4]) === Number(noDot[2]) * Number(noDot[3]) && !SERVICE.test(line)) {
        lost.push({ at: items.length, name: cleanName(noDot[1], cyrillic), price: Number(noDot[4]) / 100 });
      }
      // Рядок без ціни — можлива назва товару, ціна якого буде в наступному рядку («2 x 39,90 = 79,80»).
      // «* 2 БІГ МАК» — склад меню під позицією, не назва (OCR читає «*» як «х» чи «ж»).
      if (/^[*хxж×]\s*\d+\s/iu.test(line)) continue;
      if (/\p{L}{2,}/u.test(line) && !SERVICE.test(line) && !ADDRESS.test(line)) pending = line;
      continue;
    }
    let value = num(price[1]);
    if (DISCOUNT.test(words) || value < 0) {
      if (items.length) items[items.length - 1].price = round(items[items.length - 1].price - Math.abs(value));
      continue;
    }
    if (SERVICE.test(words) || /be3|6e3/i.test(line)) { pending = ''; continue; }
    // «Вода 1,5x 28,90»: «5x 28,90» схоже на кількість × ціну, але ціна в рядку одна — це сума позиції, не ціна за одиницю.
    const qty = (line.match(/\d[.,]\s?\d{2}(?!\d)/g)?.length ?? 0) >= 2 ? line.match(QTY) : null;
    // Лише «кількість × ціна» без суми й назви — назва й сума будуть у наступному рядку.
    const qtyLine = line.match(QTY_LINE);
    if (qtyLine) {
      pendingQty = qtyLine;
      pending = '';
      continue;
    }
    const before = line.slice(0, qty ? qty.index : price.index).trim();
    const table = qty ? null : before.match(TABLE);
    let name = cleanName(table ? table[1] : before, cyrillic);
    if (!/\p{L}{2,}/u.test(name)) name = pending ? cleanName(pending, cyrillic) : '';
    // «Молоко 2,5% 0,9л» + «2 x 39,90  79,80»: OCR прочитав «0,9л» як ціну — назва з попереднього рядка, ціна — з цього.
    if (!name && qty && wasItem) name = items.pop()!.name;
    if (!name) continue;
    // Слово «Сума» OCR не впізнав («oma»), але ціна дорівнює сумі всіх позицій вище — це підсумок чека.
    if (items.length >= 2 && Math.abs(items.reduce((t, i) => t + i.price, 0) - value) < 0.01) { total = value; break; }
    const q =qty ?? (table ? [table[0], table[2], table[3]] : pendingQty);
    if (q) ({ name, price: value } = withQty(name, value, q[1], q[2]));
    items.push({ name, price: value, category: 'Продукти' });
    pending = '';
    pendingQty = null;
    prevItem = true;
  }

  // Позицію без крапки в цінах додаємо, лише якщо саме її бракує до суми чека.
  const sum = items.reduce((t, i) => t + i.price, 0);
  const missing = total === null ? undefined : lost.find(l => Math.abs(sum + l.price - total!) < 0.01);
  if (missing) items.splice(missing.at, 0, { name: missing.name, price: missing.price, category: 'Продукти' });

  const date = text.match(/\b(\d{2})[.\-/](\d{2})[.\-/](\d{4}|\d{2})\b/);
  const time = text.match(/\b([01]\d|2[0-3]):([0-5]\d)(?::\d{2})?\b/);
  return {
    merchant: findChain(text) || findMerchant(lines),
    items,
    total,
    date: date ? `${date[3].length === 2 ? `20${date[3]}` : date[3]}-${date[2]}-${date[1]}` : undefined,
    time: time ? `${time[1]}:${time[2]}` : undefined,
  };
}

/* ---------- Джерела тексту ---------- */

let worker: Promise<import('tesseract.js').Worker> | null = null;
let ukrWorker: Promise<import('tesseract.js').Worker> | null = null; // лише українська — для назв
let report: Progress = () => {};

/** Наскільки результат схожий на правильний чек: знайдено суму, і вона збігається із сумою позицій. */
function score(r: Receipt) {
  const sum = r.items.reduce((t, i) => t + i.price, 0);
  return (r.total ? 2 : 0) + (r.total && Math.abs(sum - r.total) < 0.01 ? 5 : 0) + (r.date ? 1 : 0) + Math.min(r.items.length, 20) * 0.1;
}

async function ocr(source: CanvasImageSource, w: number, h: number, onProgress: Progress) {
  report = onProgress;
  if (!worker) {
    onProgress('Завантаження моделі розпізнавання', 0);
    const { createWorker } = await import('tesseract.js');
    worker = createWorker(['ukr', 'eng'], 1, {
      logger: m => report(m.status === 'recognizing text' ? 'Розпізнавання тексту' : 'Завантаження моделі розпізнавання', m.progress),
    });
    worker.catch(() => { worker = null; });
  }
  const tw = await worker;
  // Різним фото підходить різна обробка: плавне зменшення прибирає муар екрана, різке краще для термочеків.
  // Пробуємо варіанти (обробка × режим розмітки сторінки) і беремо той, де позиції сходяться з сумою чека.
  let best = { text: '', image: null as HTMLCanvasElement | null, psm: '6' };
  let bestScore = -1;
  let date: string | undefined; // дату міг прочитати інший варіант, ніж той, де зійшлася сума
  search: for (const smooth of [true, false]) {
    const image = prepare(source, w, h, smooth);
    for (const psm of ['6', '4']) {
      await tw.setParameters({ tessedit_pageseg_mode: psm as never, preserve_interword_spaces: '1' });
      const { data } = await tw.recognize(image);
      const parsed = parseReceipt(data.text);
      date ??= parsed.date;
      const sc = score(parsed);
      if (sc > bestScore) { best = { text: data.text, image, psm }; bestScore = sc; }
      if (sc >= 8) break search; // сума збігається з позиціями й дату знайдено — досить
    }
  }
  return { text: best.text, date, names: await ukrainianNames(best.text, best.image, best.psm) };
}

const latin = (s: string) => s.match(/[A-Za-z]/g)?.length ?? 0;
/** Латинське слово з малими літерами в українській назві («Mak», «Coyc») — помилка OCR; абревіатури (USB, KFC) — ні. */
const suspicious = (s: string) => /(?<!\p{L})(?=[A-Za-z]*[a-z])[A-Za-z]{2,}(?!\p{L})/u.test(s);
// «Скелет» назви для порівняння незалежно від того, латиницею чи кирилицею її прочитав OCR.
const SKELETON: Record<string, string> = { a: 'а', b: 'в', c: 'с', d: 'д', e: 'е', h: 'н', i: 'і', k: 'к', l: 'л', m: 'м', n: 'п', o: 'о', p: 'р', r: 'г', t: 'т', u: 'и', x: 'х', y: 'у', 0: 'о', 3: 'з' };
const skeleton = (s: string) => [...s.toLowerCase().replace(/ ×[\d,]+$/, '')].map(ch => SKELETON[ch] ?? ch).join('').replace(/[^\p{L}]/gu, '');
const latinHeavy = (s: string) => latin(s) > (s.match(/\p{Script=Cyrillic}/gu)?.length ?? 0);

/**
 * Модель «українська + англійська» надійно читає ціни й будову чека, але нечіткі кириличні назви
 * інколи віддає латиницею («Coyc Khcnoconoakmh»). Тоді той самий кадр читаємо лише українською
 * і беремо звідти назви позицій (зіставляючи за ціною), заклад і дату.
 */
async function ukrainianNames(text: string, image: HTMLCanvasElement | null, psm: string) {
  const r = parseReceipt(text);
  const cyr = (text.match(/\p{Script=Cyrillic}/gu)?.length ?? 0) >= 30; // чек українською, навіть якщо в ньому багато латинського шуму
  if (!image || !cyr || !(r.items.some(i => suspicious(i.name)) || latinHeavy(r.merchant) || !r.date)) return null;
  if (!ukrWorker) {
    const { createWorker } = await import('tesseract.js');
    ukrWorker = createWorker(['ukr'], 1);
    ukrWorker.catch(() => { ukrWorker = null; });
  }
  const uw = await ukrWorker;
  await uw.setParameters({ tessedit_pageseg_mode: psm as never, preserve_interword_spaces: '1' });
  return (await uw.recognize(image)).data.text;
}

/** Зводить основний результат і прохід українською: ціни й суми — з основного, назви кирилицею — з українського. */
export function mergeNames(main: Receipt, ukr: Receipt): Receipt {
  const used = new Set<number>();
  const items = main.items.map(item => {
    if (!suspicious(item.name)) return item;
    // Кандидат — позиція з близькою ціною, з меншою кількістю латиниці й найсхожішим написанням (не шум із малюнка на чеку).
    let k = -1;
    let bestRatio = 0.6;
    ukr.items.forEach((u, n) => {
      if (used.has(n) || latin(u.name) >= latin(item.name) || Math.abs(u.price - item.price) > Math.max(1, item.price * 0.15)) return;
      const a = skeleton(item.name), b = skeleton(u.name);
      const ratio = distance(a, b) / Math.max(a.length, b.length, 1);
      if (ratio < bestRatio) { bestRatio = ratio; k = n; }
    });
    if (k < 0) return item;
    used.add(k);
    const qty = item.name.match(/ ×[\d,]+$/)?.[0] ?? '';
    return { ...item, name: ukr.items[k].name.replace(/ ×[\d,]+$/, '') + qty };
  });
  const chain = (m: string) => CHAINS.some(([name]) => name === m);
  const merchant = chain(main.merchant) ? main.merchant : chain(ukr.merchant) ? ukr.merchant
    : latinHeavy(main.merchant) && ukr.merchant && !latinHeavy(ukr.merchant) ? ukr.merchant : main.merchant;
  return { ...main, items, merchant, date: main.date ?? ukr.date, time: main.time ?? ukr.time };
}

/**
 * Підготовка фото для OCR: сірі тони, обрізання до світлого аркуша чека (якщо він виділяється на темнішому тлі)
 * і адаптивний поріг — чорний текст на білому без тіней, шуму й фону.
 */
function prepare(source: CanvasImageSource, w: number, h: number, smooth: boolean) {
  const box = paperBox(source, w, h);
  // Масштаб — за шириною (~1400 px: висота літер ≈ 25–40 px, як любить Tesseract), а не за довшою стороною:
  // інакше довгий вузький чек зменшується так, що літери стають нерозбірливими. Площа — до 10 Мпікс.
  const scale = Math.min(1400 / box.w, 7000 / box.h, Math.sqrt(10e6 / (box.w * box.h)));
  const W = Math.round(box.w * scale);
  const H = Math.round(box.h * scale);
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  if (smooth) {
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(shrink(source, box, W, H), 0, 0, W, H);
  } else ctx.drawImage(source, box.x, box.y, box.w, box.h, 0, 0, W, H);
  const px = ctx.getImageData(0, 0, W, H);
  const d = px.data;
  const g = new Float32Array(W * H);
  for (let i = 0; i < g.length; i++) g[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
  // Інтегральне зображення: середня яскравість у вікні навколо кожного пікселя за O(1).
  const S = new Float64Array((W + 1) * (H + 1));
  for (let y = 0; y < H; y++) {
    let row = 0;
    for (let x = 0; x < W; x++) { row += g[y * W + x]; S[(y + 1) * (W + 1) + x + 1] = S[y * (W + 1) + x + 1] + row; }
  }
  const r = Math.max(8, Math.round(Math.min(W, H) / 80));
  for (let y = 0; y < H; y++) {
    const y0 = Math.max(0, y - r), y1 = Math.min(H, y + r + 1);
    for (let x = 0; x < W; x++) {
      const x0 = Math.max(0, x - r), x1 = Math.min(W, x + r + 1);
      const mean = (S[y1 * (W + 1) + x1] - S[y0 * (W + 1) + x1] - S[y1 * (W + 1) + x0] + S[y0 * (W + 1) + x0]) / ((x1 - x0) * (y1 - y0));
      const i = (y * W + x) * 4;
      d[i] = d[i + 1] = d[i + 2] = g[y * W + x] < mean * 0.85 ? 0 : 255;
    }
  }
  ctx.putImageData(px, 0, 0);
  return canvas;
}

/**
 * Зменшення вдвічі за крок: Safari при різкому зменшенні бере пікселі без усереднення,
 * і муар від екрана чи текстура паперу перетворюються на «літери».
 */
function shrink(source: CanvasImageSource, box: { x: number; y: number; w: number; h: number }, W: number, H: number): CanvasImageSource {
  let img: CanvasImageSource = source;
  let { x, y, w, h } = box;
  while (w / 2 >= W && h / 2 >= H) {
    const c = document.createElement('canvas');
    c.width = Math.round(w / 2);
    c.height = Math.round(h / 2);
    const ctx = c.getContext('2d')!;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, x, y, w, h, 0, 0, c.width, c.height);
    img = c;
    x = 0; y = 0; w = c.width; h = c.height;
  }
  if (img === source || x || y) { // ще не обрізано — обрізаємо без масштабу
    const c = document.createElement('canvas');
    c.width = Math.round(w);
    c.height = Math.round(h);
    c.getContext('2d')!.drawImage(img, x, y, w, h, 0, 0, c.width, c.height);
    img = c;
  }
  return img;
}

/** Межі світлого аркуша на фото (за зменшеною копією); якщо аркуш не виділяється з тла — усе зображення. */
function paperBox(source: CanvasImageSource, w: number, h: number) {
  const all = { x: 0, y: 0, w, h };
  const k = 400 / Math.max(w, h);
  if (k >= 1) return all;
  const sw = Math.round(w * k), sh = Math.round(h * k);
  const c = document.createElement('canvas');
  c.width = sw;
  c.height = sh;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(source, 0, 0, sw, sh);
  const d = ctx.getImageData(0, 0, sw, sh).data;
  const g = new Float32Array(sw * sh);
  const hist = new Array<number>(256).fill(0);
  for (let i = 0; i < g.length; i++) { g[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]; hist[Math.round(g[i])]++; }
  // Поріг Оцу: найкраще розділяє світлий аркуш і тло.
  let t = 128, best = 0, sum = 0, sumB = 0, wB = 0;
  for (let v = 0; v < 256; v++) sum += v * hist[v];
  for (let v = 0; v < 256; v++) {
    wB += hist[v];
    if (!wB || wB === g.length) continue;
    sumB += v * hist[v];
    const mB = sumB / wB, mF = (sum - sumB) / (g.length - wB);
    const between = wB * (g.length - wB) * (mB - mF) ** 2;
    if (between > best) { best = between; t = v; }
  }
  const rows = Array.from({ length: sh }, (_, y) => { let n = 0; for (let x = 0; x < sw; x++) n += g[y * sw + x] > t ? 1 : 0; return n / sw; });
  const cols = Array.from({ length: sw }, (_, x) => { let n = 0; for (let y = 0; y < sh; y++) n += g[y * sw + x] > t ? 1 : 0; return n / sh; });
  const span = (a: number[]) => {
    const i = a.findIndex(v => v > 0.25);
    let j = a.length - 1;
    while (j > i && a[j] <= 0.25) j--;
    return i < 0 ? null : [i, j];
  };
  const ys = span(rows), xs = span(cols);
  if (!ys || !xs) return all;
  const pad = 0.03 * Math.max(sw, sh);
  const x0 = Math.max(0, Math.floor(xs[0] - pad)), x1 = Math.min(sw, Math.ceil(xs[1] + 1 + pad));
  const y0 = Math.max(0, Math.floor(ys[0] - pad)), y1 = Math.min(sh, Math.ceil(ys[1] + 1 + pad));
  const area = ((x1 - x0) * (y1 - y0)) / (sw * sh);
  if (area > 0.9 || area < 0.1) return all;
  // Обрізаємо лише тоді, коли аркуш помітно світліший за тло (на білому столі краї не вгадати).
  let inS = 0, inN = 0, outS = 0, outN = 0;
  for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
    if (x >= x0 && x < x1 && y >= y0 && y < y1) { inS += g[y * sw + x]; inN++; } else { outS += g[y * sw + x]; outN++; }
  }
  if (!outN || inS / inN - outS / outN < 40) return all;
  return { x: x0 / k, y: y0 / k, w: (x1 - x0) / k, h: (y1 - y0) / k };
}

async function pdfText(file: Blob, onProgress: Progress) {
  onProgress('Читання PDF', 0);
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
  const pdf = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  let text = '';
  for (let n = 1; n <= Math.min(pdf.numPages, 3); n++) {
    const page = await pdf.getPage(n);
    const content = await page.getTextContent();
    // Збираємо фрагменти в рядки за вертикальною координатою.
    const rows = new Map<number, { x: number; s: string }[]>();
    for (const it of content.items) {
      if (!('str' in it) || !it.str.trim()) continue;
      const y = Math.round(it.transform[5] / 3);
      rows.set(y, [...(rows.get(y) ?? []), { x: it.transform[4], s: it.str }]);
    }
    text += [...rows.entries()].sort((a, b) => b[0] - a[0]).map(([, r]) => r.sort((a, b) => a.x - b.x).map(p => p.s).join(' ')).join('\n') + '\n';
  }
  if (text.replace(/\s/g, '').length > 20) return text;
  // Скан у PDF без текстового шару — рендеримо першу сторінку й розпізнаємо як фото.
  const page = await pdf.getPage(1);
  const viewport = page.getViewport({ scale: 2.5 });
  const canvas = document.createElement('canvas');
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  await page.render({ canvas, viewport }).promise;
  return (await ocr(canvas, canvas.width, canvas.height, onProgress)).text;
}

export async function readReceipt(source: Blob | HTMLCanvasElement, onProgress: Progress = () => {}): Promise<Receipt & { text: string }> {
  const { text, names, date } = source instanceof HTMLCanvasElement
    ? await ocr(source, source.width, source.height, onProgress)
    : source.type === 'application/pdf'
      ? { text: await pdfText(source, onProgress), names: null, date: undefined }
      : await imageText(source, onProgress);
  const main = parseReceipt(text);
  const r = names ? mergeNames(main, parseReceipt(names)) : main;
  return { ...r, date: r.date ?? date, text };
}

/**
 * Повторює дію кілька разів: WebKit інколи з першого разу не читає вибраний файл (NotFoundError)
 * або не завантажує blob-URL. Помилка лишається, лише якщо файл справді не відкривається (напр., HEIC).
 */
async function retry<T>(action: () => Promise<T>) {
  for (let i = 0; ; i++) {
    try {
      return await action();
    } catch (e) {
      if (i === 9) throw e;
      await new Promise(r => setTimeout(r, 200));
    }
  }
}

function loadImage(file: Blob) {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.src = url;
  return img.decode().then(() => img).finally(() => URL.revokeObjectURL(url));
}

async function imageText(source: Blob, onProgress: Progress) {
  // Копія в пам'яті: файл із диска WebKit може не віддати повторно. (createImageBitmap не підходить:
  // у WebKit він дає порожнє зображення на полотні з willReadFrequently.)
  const file = await retry(async () => new Blob([await source.arrayBuffer()], { type: source.type }));
  const img = await retry(() => loadImage(file)).catch(() => { throw new Error('image'); });
  return ocr(img, img.naturalWidth, img.naturalHeight, onProgress);
}
