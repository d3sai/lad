// Розпізнавання чеків: текст із PDF (pdf.js) або OCR фото (Tesseract.js, українська + англійська),
// далі розбір тексту фіскального чека на позиції, суму, заклад і дату.
import type { Item } from './data';

export interface Receipt { merchant: string; items: Item[]; total: number | null; date?: string; time?: string }

type Progress = (stage: string, value: number) => void;

/* ---------- Розбір тексту ---------- */

const PRICE_END = /(-?\d{1,6}[.,]\s?\d{2})\s*[А-ЯA-Z*#]?\s*$/i;
const QTY = /(?:^|\s)(\d+(?:[.,]\d+)?)\s*[xх×*]\s*(\d{1,6}[.,]\d{2})/i;
// \b у JS не працює з кирилицею, тому межі слів — через (?<!\p{L}) і (?!\p{L}).
const TOTAL = /(?<!\p{L})(сума|сумма|до\s*сплати|разом|всього|усього|итого|total)(?!\p{L})/iu;
const SERVICE = /(пдв|пдфо|акциз|готівк|безгот|картк|решта|отримано|оплат|касир|термінал|rrn|auth|visa|mastercard|платіжн|еквайр|номер|фіскальн|прро|дякуємо|тел[.:]|www|http|(?<!\p{L})(чек|фн|зн|пн|ід|ін|код)(?!\p{L}))/iu;
const LEGAL = /(?<!\p{L})(тов|фоп|пп|ат|прат)(?!\p{L})\.?/giu;
const DISCOUNT = /(знижк|скидк|discount)/i;
const ADDRESS = /(^|\s)(м\.|вул\.?|просп|пр-т|бульв|пл\.|буд\.|обл\.|район|смт|с\.)\s/i;

const num = (s: string) => Number(s.replace(/\s/g, '').replace(',', '.'));
const titleCase = (s: string) => (s === s.toUpperCase() ? s.toLowerCase().replace(/(^|[\s«"-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase()) : s);

function cleanName(s: string) {
  return s.replace(QTY, '').replace(/[=]+\s*$/, '').replace(/^\d{4,}\s+/, '').replace(/\s{2,}/g, ' ').trim();
}

function findMerchant(lines: string[]) {
  const head = lines.slice(0, 6).filter(l => /\p{L}{3,}/u.test(l) && !ADDRESS.test(l) && !SERVICE.test(l) && !PRICE_END.test(l));
  const legal = head.find(l => /[«"“]/.test(l) || l.search(LEGAL) >= 0) ?? head[0];
  if (!legal) return '';
  const quoted = legal.match(/[«"“]([^»"”]+)[»"”]?/);
  const name = quoted ? quoted[1] : legal.replace(LEGAL, '');
  return titleCase(name.trim());
}

export function parseReceipt(text: string): Receipt {
  const lines = text.split(/\r?\n/).map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const items: Item[] = [];
  let total: number | null = null;
  let pending = '';

  for (const line of lines) {
    const price = line.match(PRICE_END);
    if (TOTAL.test(line) && price && !/пдв/i.test(line)) { total = Math.abs(num(price[1])); break; }
    if (!price) {
      // Рядок без ціни — можлива назва товару, ціна якого буде в наступному рядку («2 x 39,90 = 79,80»).
      if (/\p{L}{2,}/u.test(line) && !SERVICE.test(line) && !ADDRESS.test(line)) pending = line;
      continue;
    }
    const value = num(price[1]);
    if (DISCOUNT.test(line) || value < 0) {
      if (items.length) items[items.length - 1].price = Math.round((items[items.length - 1].price - Math.abs(value)) * 100) / 100;
      continue;
    }
    if (SERVICE.test(line)) { pending = ''; continue; }
    const qty = line.match(QTY);
    let name = cleanName(line.slice(0, qty ? qty.index : price.index));
    if (!/\p{L}{2,}/u.test(name)) name = pending;
    if (!name) continue;
    if (qty && num(qty[1]) !== 1) {
      const q = qty[1].replace('.', ',');
      name += ` ×${q.includes(',') ? q.replace(/0+$/, '').replace(/,$/, '') : q}`;
    }
    items.push({ name, price: value, category: 'Продукти' });
    pending = '';
  }

  const date = text.match(/\b(\d{2})[.\-/](\d{2})[.\-/](\d{4}|\d{2})\b/);
  const time = text.match(/\b([01]\d|2[0-3]):([0-5]\d)(?::\d{2})?\b/);
  return {
    merchant: findMerchant(lines),
    items,
    total,
    date: date ? `${date[3].length === 2 ? `20${date[3]}` : date[3]}-${date[2]}-${date[1]}` : undefined,
    time: time ? `${time[1]}:${time[2]}` : undefined,
  };
}

/* ---------- Джерела тексту ---------- */

let worker: Promise<import('tesseract.js').Worker> | null = null;
let report: Progress = () => {};

async function ocr(image: HTMLCanvasElement, onProgress: Progress) {
  report = onProgress;
  if (!worker) {
    onProgress('Завантаження моделі розпізнавання', 0);
    const { createWorker, PSM } = await import('tesseract.js');
    worker = createWorker(['ukr', 'eng'], 1, {
      logger: m => report(m.status === 'recognizing text' ? 'Розпізнавання тексту' : 'Завантаження моделі розпізнавання', m.progress),
    }).then(async w => {
      await w.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_COLUMN, preserve_interword_spaces: '1' });
      return w;
    });
    worker.catch(() => { worker = null; });
  }
  const { data } = await (await worker).recognize(image);
  return data.text;
}

/** Зображення → полотно в сірих тонах з підсиленим контрастом (краще для OCR). */
async function toCanvas(file: Blob) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return prepare(img, img.naturalWidth, img.naturalHeight);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function prepare(source: CanvasImageSource, w: number, h: number) {
  const scale = Math.min(2400 / Math.max(w, h), Math.max(1, 1200 / w));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  const px = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = px.data;
  let lo = 255, hi = 0;
  for (let i = 0; i < d.length; i += 4) {
    const y = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    d[i] = y;
    if (y < lo) lo = y;
    if (y > hi) hi = y;
  }
  const k = 255 / Math.max(1, hi - lo);
  for (let i = 0; i < d.length; i += 4) { const y = (d[i] - lo) * k; d[i] = d[i + 1] = d[i + 2] = y; }
  ctx.putImageData(px, 0, 0);
  return canvas;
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
  return ocr(prepare(canvas, canvas.width, canvas.height), onProgress);
}

export async function readReceipt(source: Blob | HTMLCanvasElement, onProgress: Progress = () => {}): Promise<Receipt & { text: string }> {
  const text = source instanceof HTMLCanvasElement
    ? await ocr(source, onProgress)
    : source.type === 'application/pdf'
      ? await pdfText(source, onProgress)
      : await ocr(await toCanvas(source), onProgress);
  return { ...parseReceipt(text), text };
}
