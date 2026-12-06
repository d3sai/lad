import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { NavBar } from '../components/ui';
import type { Item } from '../data';
import { formatUAH } from '../money';
import { useStore } from '../store';

// shortcut: розпізнавання чека імітоване (фіксовані позиції з макета), справжній OCR — поза межами ЛР7.
const RECOGNIZED: Item[] = [
  { name: 'Сир кисломолочний', price: 89, category: 'Продукти' },
  { name: 'Гречка, 1 кг', price: 62.5, category: 'Продукти' },
  { name: 'Банани, 1,1 кг', price: 49.4, category: 'Продукти' },
  { name: 'Вода мінеральна, 1,5 л', price: 28.9, category: 'Продукти' },
];

export default function Scan() {
  const navigate = useNavigate();
  const { addExpense } = useStore();
  const camera = useRef<HTMLInputElement>(null);
  const files = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState('');
  const total = RECOGNIZED.reduce((s, i) => s + i.price, 0);

  useEffect(() => () => URL.revokeObjectURL(preview), [preview]);

  const pick = (input: HTMLInputElement) => {
    const file = input.files?.[0];
    if (file) setPreview(URL.createObjectURL(file));
  };

  const save = () => {
    addExpense({ merchant: 'Чек · 4 позиції', category: 'Продукти', amount: total, icon: 'shopping-cart', items: RECOGNIZED });
    navigate('/expenses', { replace: true });
  };

  return (
    <div className="page">
      <NavBar back="‹ Назад" fallback="/add" title="Сканування чека" />
      <div className="camera" style={preview ? { backgroundImage: `url(${preview})` } : undefined}>
        {!preview && (
          <>
            <div className="camera-frame"><span className="caption">камера</span></div>
            <p className="caption camera-hint">Розмістіть чек у рамці</p>
          </>
        )}
      </div>
      <div className="scan-actions">
        <button type="button" className="btn btn-outline" onClick={() => files.current?.click()}>З фото</button>
        <button type="button" className="shutter" aria-label="Зробити знімок" onClick={() => camera.current?.click()} />
        <button type="button" className="btn btn-outline" onClick={() => files.current?.click()}>З файлів</button>
        <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={e => pick(e.currentTarget)} />
        <input ref={files} type="file" accept="image/*,application/pdf" hidden onChange={e => pick(e.currentTarget)} />
      </div>
      <section className="card result" aria-labelledby="result-title">
        <h2 className="result-head button-text" id="result-title">
          <span>Розпізнано {RECOGNIZED.length} позиції</span><span>{formatUAH(total)}</span>
        </h2>
        <ul>
          {RECOGNIZED.map(i => (
            <li key={i.name} className="caption"><span>{i.name}</span><span>{formatUAH(i.price)}</span></li>
          ))}
        </ul>
        <button type="button" className="btn btn-primary btn-block" onClick={save}>Зберегти як витрату</button>
      </section>
    </div>
  );
}
