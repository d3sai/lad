import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { NavBar } from '../components/ui';
import type { Item } from '../data';
import { today } from '../dates';
import { formatUAH, parseAmount } from '../money';
import { prepare, readReceipt } from '../receipt';
import { guess } from '../rules';
import { useStore } from '../store';

interface Draft { merchant: string; items: { name: string; price: string }[]; total: string; date?: string; time?: string }

const money = (n: number) => n.toFixed(2).replace('.', ',');

export default function Scan() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const attachTo = params.get('attach');
  const { addExpense, updateExpense, expenseById } = useStore();
  const camera = useRef<HTMLInputElement>(null);
  const photos = useRef<HTMLInputElement>(null);
  const files = useRef<HTMLInputElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [preview, setPreview] = useState('');
  const [status, setStatus] = useState<{ stage: string; value: number } | null>(null);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState<Draft | null>(null);

  useEffect(() => () => stream?.getTracks().forEach(t => t.stop()), [stream]);
  useEffect(() => () => { if (preview.startsWith('blob:')) URL.revokeObjectURL(preview); }, [preview]);
  useEffect(() => { if (video.current && stream) video.current.srcObject = stream; }, [stream]);

  const recognize = async (source: Blob | HTMLCanvasElement) => {
    setError('');
    setDraft(null);
    setStatus({ stage: 'Підготовка', value: 0 });
    try {
      const r = await readReceipt(source, (stage, value) => setStatus({ stage, value }));
      const sum = r.items.reduce((s, i) => s + i.price, 0);
      setDraft({
        merchant: r.merchant,
        items: r.items.map(i => ({ name: i.name, price: money(i.price) })),
        total: money(r.total ?? sum),
        date: r.date && r.date <= today() ? r.date : undefined,
        time: r.time,
      });
      if (!r.items.length && !r.total) setError('Не вдалося знайти позиції й суму. Спробуйте чіткіше фото або введіть дані вручну.');
    } catch {
      setError('Не вдалося прочитати файл. Перевірте підключення до інтернету (модель розпізнавання завантажується один раз) і спробуйте ще.');
    } finally {
      setStatus(null);
    }
  };

  const pick = (input: HTMLInputElement) => {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    setPreview(file.type.startsWith('image/') ? URL.createObjectURL(file) : '');
    void recognize(file);
  };

  const shutter = async () => {
    if (stream && video.current) {
      const v = video.current;
      const canvas = prepare(v, v.videoWidth, v.videoHeight);
      setPreview(canvas.toDataURL('image/jpeg', 0.8));
      stream.getTracks().forEach(t => t.stop());
      setStream(null);
      void recognize(canvas);
      return;
    }
    try {
      setPreview('');
      setStream(await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1920 } }, audio: false }));
    } catch {
      camera.current?.click(); // камера недоступна (немає дозволу або пристрою) — системна зйомка фото
    }
  };

  const items: Item[] = (draft?.items ?? [])
    .filter(i => i.name.trim() && parseAmount(i.price) > 0)
    .map(i => ({ name: i.name.trim(), price: parseAmount(i.price), category: guess(draft?.merchant ?? '').category }));
  const total = parseAmount(draft?.total ?? '');

  const save = () => {
    if (!draft || total <= 0) return;
    const g = guess(draft.merchant);
    if (attachTo && expenseById(attachTo)) {
      updateExpense(attachTo, { items });
      navigate(-1);
      return;
    }
    addExpense({
      merchant: draft.merchant.trim() || `Чек · ${items.length} позиції`, category: g.category, icon: g.icon,
      amount: total, items, ...(draft.date ? { day: draft.date } : {}), ...(draft.time ? { time: draft.time } : {}),
    });
    navigate('/expenses', { replace: true });
  };

  const setItem = (n: number, field: 'name' | 'price', value: string) =>
    draft && setDraft({ ...draft, items: draft.items.map((i, k) => (k === n ? { ...i, [field]: value } : i)) });

  return (
    <div className="page">
      <NavBar back="‹ Назад" fallback="/add" title="Сканування чека" />
      <div className="camera" style={preview ? { backgroundImage: `url(${preview})` } : undefined}>
        {stream && <video ref={video} className="camera-video" autoPlay playsInline muted />}
        {!preview && (
          <>
            <div className="camera-frame"><span className="caption">{stream ? '' : 'камера'}</span></div>
            <p className="caption camera-hint">{stream ? 'Розмістіть чек у рамці й натисніть кнопку' : 'Розмістіть чек у рамці'}</p>
          </>
        )}
      </div>
      <div className="scan-actions">
        <button type="button" className="btn btn-outline" onClick={() => photos.current?.click()}>З фото</button>
        <button type="button" className="shutter" aria-label={stream ? 'Зробити знімок' : 'Увімкнути камеру'} onClick={shutter} disabled={!!status} />
        <button type="button" className="btn btn-outline" onClick={() => files.current?.click()}>З файлів</button>
        <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={e => pick(e.currentTarget)} />
        <input ref={photos} type="file" accept="image/*" hidden onChange={e => pick(e.currentTarget)} />
        <input ref={files} type="file" accept="image/*,application/pdf" hidden onChange={e => pick(e.currentTarget)} data-testid="receipt-file" />
      </div>

      {status && (
        <div className="card result" role="status">
          <p className="button-text">{status.stage}…</p>
          <progress className="progress" max={1} value={status.value} aria-label={status.stage} />
        </div>
      )}
      {error && <p className="card result warn-text" role="alert">{error}</p>}

      {draft ? (
        <section className="card result" aria-labelledby="result-title">
          <h2 className="result-head button-text" id="result-title">
            <span>Розпізнано {items.length} {items.length === 1 ? 'позицію' : items.length < 5 && items.length > 0 ? 'позиції' : 'позицій'}</span>
            <span>{formatUAH(total)}</span>
          </h2>
          <label className="result-row">
            <span className="caption secondary">Заклад</span>
            <input className="result-input" value={draft.merchant} onChange={e => setDraft({ ...draft, merchant: e.target.value })} placeholder="Назва закладу" />
          </label>
          <ul>
            {draft.items.map((i, n) => (
              <li key={n} className="caption result-item">
                <input className="result-input" aria-label={`Позиція ${n + 1}`} value={i.name} onChange={e => setItem(n, 'name', e.target.value)} />
                <input className="result-input price" aria-label={`Ціна позиції ${n + 1}, ₴`} inputMode="decimal" value={i.price} onChange={e => setItem(n, 'price', e.target.value)} />
                <button type="button" className="result-remove" aria-label={`Видалити позицію ${n + 1}`}
                  onClick={() => setDraft({ ...draft, items: draft.items.filter((_, k) => k !== n) })}>×</button>
              </li>
            ))}
          </ul>
          <button type="button" className="link-more caption-strong" onClick={() => setDraft({ ...draft, items: [...draft.items, { name: '', price: '' }] })}>+ Додати позицію</button>
          <label className="result-row">
            <span className="caption-strong">Разом, ₴</span>
            <input className="result-input price button-text" inputMode="decimal" value={draft.total} onChange={e => setDraft({ ...draft, total: e.target.value })} />
          </label>
          <button type="button" className="btn btn-primary btn-block" onClick={save} disabled={total <= 0}>
            {attachTo ? 'Прикріпити до запису' : 'Зберегти як витрату'}
          </button>
        </section>
      ) : !status && !error && (
        <p className="caption secondary center scan-tip">Сфотографуйте чек або оберіть фото чи PDF — позиції та суму буде розпізнано автоматично, а перед збереженням їх можна виправити.</p>
      )}
    </div>
  );
}
