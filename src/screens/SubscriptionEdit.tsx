import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import { Icon, NavBar } from '../components/ui';
import type { IconName } from '../data';
import { parseAmount } from '../money';
import { useStore } from '../store';

const ICONS: { name: IconName; label: string }[] = [
  { name: 'tv', label: 'Відео' }, { name: 'music', label: 'Музика' }, { name: 'cloud', label: 'Сховище' },
  { name: 'dumbbell', label: 'Спорт' }, { name: 'newspaper', label: 'Новини' },
];

export default function SubscriptionEdit() {
  const { sid } = useParams();
  const { subscriptions, saveSubscription, removeSubscription, showToast } = useStore();
  const navigate = useNavigate();
  const current = subscriptions.find(s => s.id === sid);
  const [name, setName] = useState(current?.name ?? '');
  const [amount, setAmount] = useState(current ? String(current.amount).replace('.', ',') : '');
  const [day, setDay] = useState(current?.day ?? new Date().getDate());
  const [icon, setIcon] = useState<IconName>(current?.icon ?? 'tv');
  if (sid !== 'new' && !current) return <Navigate to="/planning/subscriptions" replace />;

  const valid = name.trim() !== '' && parseAmount(amount) > 0;
  const back = () => navigate('/planning/subscriptions', { replace: true });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    saveSubscription({ id: current?.id, name: name.trim(), amount: parseAmount(amount), day, icon });
    showToast(current ? 'Зміни збережено' : 'Підписку додано');
    back();
  };
  const remove = () => {
    if (!current || !window.confirm(`Видалити підписку «${current.name}»?`)) return;
    removeSubscription(current.id);
    back();
  };

  return (
    <form className="page" onSubmit={submit}>
      <NavBar back="‹ Назад" fallback="/planning/subscriptions" title={current ? 'Підписка' : 'Нова підписка'} />
      <label className="text-field">
        <span className="caption secondary">Назва</span>
        <input value={name} onChange={e => setName(e.target.value)} placeholder="Наприклад, Netflix" required />
      </label>
      <label className="text-field">
        <span className="caption secondary">Сума на місяць, ₴</span>
        <input value={amount} onChange={e => setAmount(e.target.value)} inputMode="decimal" placeholder="0,00" required />
      </label>
      <label className="text-field">
        <span className="caption secondary">День списання</span>
        <select value={day} onChange={e => setDay(Number(e.target.value))}>
          {Array.from({ length: 31 }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}-го числа</option>)}
        </select>
      </label>
      <p className="caption secondary add-label">Іконка</p>
      <div className="chips wrap" role="radiogroup" aria-label="Іконка">
        {ICONS.map(i => (
          <button key={i.name} type="button" role="radio" aria-checked={icon === i.name} className="chip chip-icon" onClick={() => setIcon(i.name)}>
            <Icon name={i.name} size={18} />{i.label}
          </button>
        ))}
      </div>
      <div className={current ? 'btn-pair' : 'form-actions'}>
        <button type="submit" className="btn btn-primary btn-m" disabled={!valid}>Зберегти</button>
        {current && <button type="button" className="btn btn-danger btn-m" onClick={remove}>Видалити</button>}
      </div>
    </form>
  );
}
