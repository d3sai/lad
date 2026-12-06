import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { Icon, NavBar, Segmented } from '../components/ui';
import { CATEGORIES, CATEGORY_ICON, type Category } from '../data';
import { today } from '../dates';
import { guess } from '../rules';
import { applyKey, displayAmount, parseAmount } from '../money';
import { useStore } from '../store';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', '⌫'];
const MODES = [{ value: 'quick', label: 'Швидко' }, { value: 'detail', label: 'Детально' }] as const;

export default function AddExpense() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { expenses, cards, addExpense, updateExpense } = useStore();
  const editing = expenses.find(e => e.id === params.get('edit'));

  const [mode, setMode] = useState<'quick' | 'detail'>('quick');
  const [value, setValue] = useState(editing ? String(editing.amount).replace('.', ',') : '');
  const [category, setCategory] = useState<Category>(editing?.category ?? 'Продукти');
  const [merchant, setMerchant] = useState(editing?.merchant ?? '');
  const [day, setDay] = useState(editing?.day ?? today());
  const [card, setCard] = useState(editing?.card ?? '');
  const amount = parseAmount(value);

  const save = () => {
    if (amount <= 0) return;
    const g = guess(merchant);
    const icon = g.sure && g.category === category ? g.icon : CATEGORY_ICON[category];
    const fields = { merchant: merchant.trim() || 'Ручний запис', category, amount, icon, day, ...(card ? { card } : {}) };
    if (editing) {
      updateExpense(editing.id, fields);
      navigate(`/expenses/${editing.id}`, { replace: true });
    } else {
      addExpense(fields);
      navigate('/expenses', { replace: true });
    }
  };

  // Введення суми з фізичної клавіатури (комп’ютер, iPad з клавіатурою).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, select, textarea') || e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key === 'Backspace' ? '⌫' : e.key === '.' ? ',' : e.key;
      if (/^[\d,⌫]$/.test(key)) { e.preventDefault(); setValue(v => applyKey(v, key)); }
      else if (e.key === 'Enter') save();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // Ряд категорій гортається: затінення праворуч показує, що далі є ще категорії, а вибрана завжди видна.
  const chips = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  const checkMore = () => { const el = chips.current; if (el) setMore(el.scrollLeft + el.clientWidth < el.scrollWidth - 2); };
  useEffect(() => {
    chips.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    checkMore();
  }, [category]);
  useEffect(() => { window.addEventListener('resize', checkMore); return () => window.removeEventListener('resize', checkMore); }, []);

  return (
    <div className="page add">
      <NavBar
        back="Скасувати"
        fallback="/expenses"
        title={editing ? 'Редагування' : 'Нова витрата'}
        right={<button type="button" className="nav-side nav-right done" disabled={amount <= 0} onClick={save}>Готово</button>}
      />
      <Segmented label="Режим введення" options={MODES} value={mode} onChange={setMode} />

      <p className="caption secondary center add-label" id="amount-label">Сума</p>
      <output className="amount-xl center add-amount" aria-labelledby="amount-label" aria-live="polite">
        {displayAmount(value)}{' '}₴
      </output>

      {mode === 'detail' && (
        <label className="text-field">
          <span className="caption secondary">Заклад</span>
          <input value={merchant} onChange={e => { setMerchant(e.target.value); const g = guess(e.target.value); if (g.sure) setCategory(g.category); }}
            placeholder="Наприклад, Кав’ярня «Зерно»" />
        </label>
      )}
      {mode === 'detail' && (
        <div className="field-pair">
          <label className="text-field">
            <span className="caption secondary">Дата</span>
            <input type="date" value={day} max={today()} onChange={e => e.target.value && setDay(e.target.value)} />
          </label>
          <label className="text-field">
            <span className="caption secondary">Картка</span>
            <select value={card} onChange={e => setCard(e.target.value)}>
              <option value="">Готівка / інше</option>
              {cards.map(c => <option key={c}>{c}</option>)}
            </select>
          </label>
        </div>
      )}

      <div className={`chips${more ? ' more' : ''}`} role="radiogroup" aria-label="Категорія" ref={chips} onScroll={checkMore}>
        {CATEGORIES.map(c => (
          <button key={c} type="button" role="radio" aria-checked={c === category} className="chip" onClick={() => setCategory(c)}>
            {c}
          </button>
        ))}
      </div>

      <Link to="/scan" className="btn btn-outline btn-block btn-scan">
        <Icon name="receipt-text" size={20} />Сканувати чек
      </Link>

      <div className="keypad">
        {KEYS.map(k => (
          <button key={k} type="button" className="key" onClick={() => setValue(v => applyKey(v, k))}
            aria-label={k === '⌫' ? 'Стерти' : k === ',' ? 'Кома' : undefined}>
            {k}
          </button>
        ))}
      </div>
    </div>
  );
}
