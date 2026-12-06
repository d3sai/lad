import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { Icon, NavBar, Segmented } from '../components/ui';
import { CATEGORY_ICON, type Category } from '../data';
import { applyKey, displayAmount, parseAmount } from '../money';
import { useStore } from '../store';

const QUICK: Category[] = ['Продукти', 'Кафе', 'Транспорт', 'Побут'];
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', '⌫'];
const MODES = [{ value: 'quick', label: 'Швидко' }, { value: 'detail', label: 'Детально' }] as const;

export default function AddExpense() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { expenses, addExpense, updateExpense } = useStore();
  const editing = expenses.find(e => e.id === params.get('edit'));

  const [mode, setMode] = useState<'quick' | 'detail'>('quick');
  const [value, setValue] = useState(editing ? String(editing.amount).replace('.', ',') : '');
  const [category, setCategory] = useState<Category>(editing?.category ?? 'Продукти');
  const [merchant, setMerchant] = useState(editing?.merchant ?? '');
  const amount = parseAmount(value);

  const save = () => {
    const fields = { merchant: merchant.trim() || 'Ручний запис', category, amount, icon: CATEGORY_ICON[category] };
    if (editing) {
      updateExpense(editing.id, fields);
      navigate(`/expenses/${editing.id}`, { replace: true });
    } else {
      addExpense(fields);
      navigate('/expenses', { replace: true });
    }
  };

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
          <input value={merchant} onChange={e => setMerchant(e.target.value)} placeholder="Наприклад, Кав’ярня «Зерно»" />
        </label>
      )}

      <div className="chips" role="radiogroup" aria-label="Категорія">
        {QUICK.map(c => (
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
