import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { IconBox, LargeHeader, Segmented, Toggle } from '../components/ui';
import { dayMonth, nextCharge } from '../dates';
import { formatUAH, parseAmount } from '../money';
import { useStore } from '../store';

const TABS = [{ value: 'subscriptions', label: 'Підписки' }, { value: 'shopping', label: 'Список покупок' }] as const;
type Tab = (typeof TABS)[number]['value'];

export default function Planning() {
  const { tab } = useParams();
  const navigate = useNavigate();
  if (tab !== 'subscriptions' && tab !== 'shopping') return <Navigate to="/planning/subscriptions" replace />;

  return (
    <div className="page">
      <LargeHeader title="Планування" />
      <Segmented<Tab> label="Розділ планування" options={TABS} value={tab} onChange={t => navigate(`/planning/${t}`, { replace: true })} />
      {tab === 'subscriptions' ? <Subscriptions /> : <Shopping />}
    </div>
  );
}

function Subscriptions() {
  const store = useStore();
  const { reminder, setReminder, reminderDays, setReminderDays } = store;
  const subscriptions = store.subscriptions
    .map(s => ({ ...s, date: nextCharge(s.day) }))
    .sort((a, b) => a.date.localeCompare(b.date));
  const total = subscriptions.reduce((s, x) => s + x.amount, 0);
  const next = subscriptions[0];

  return (
    <>
      <section className="card summary">
        <p className="caption secondary">Сума за місяць</p>
        <p className="h1">{formatUAH(total)}</p>
        <hr />
        <p className="caption secondary">Найближче списання</p>
        {next ? (
          <p className="summary-line">
            <span className="body">{next.name} · {dayMonth(next.date)}</span>
            <span className="amount-s">{formatUAH(next.amount)}</span>
          </p>
        ) : <p className="body secondary">Підписок ще немає</p>}
      </section>
      <h2 className="section-label">Усі підписки · {subscriptions.length}</h2>
      <ul className="rows rows-plain">
        {subscriptions.map(s => (
          <li key={s.id}>
            <Link to={`/planning/subscriptions/${s.id}`} className="row">
              <IconBox name={s.icon} />
              <span className="row-text">
                <span className="body">{s.name}</span>
                <span className="caption secondary">{dayMonth(s.date)}</span>
              </span>
              <span className="amount-s">{formatUAH(s.amount)}</span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="card settings-card">
        <button type="button" role="switch" aria-checked={reminder} className="setting-row" onClick={() => setReminder(!reminder)}>
          <span className="body">Нагадувати про списання</span>
          <Toggle checked={reminder} />
        </button>
        <label className={`setting-row ${reminder ? '' : 'is-disabled'}`}>
          <span className="body">Коли</span>
          <select className="inline-select secondary" value={reminderDays} disabled={!reminder}
            onChange={e => setReminderDays(Number(e.target.value))}>
            <option value={1}>За 1 день ›</option>
            <option value={2}>За 2 дні ›</option>
            <option value={3}>За 3 дні ›</option>
          </select>
        </label>
      </div>
      <Link to="/planning/subscriptions/new" className="add-row button-text">
        <span className="add-box" aria-hidden="true">+</span>Додати підписку
      </Link>
    </>
  );
}

function Shopping() {
  const { shopping, toggleItem, addItem, clearDone } = useStore();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const total = shopping.reduce((s, i) => s + i.price, 0);
  const done = shopping.filter(i => i.done);
  const left = total - done.reduce((s, i) => s + i.price, 0);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    addItem(name.trim(), parseAmount(price));
    setName('');
    setPrice('');
    setAdding(false);
  };

  return (
    <>
      <section className="card summary summary-row">
        <div>
          <p className="caption secondary">Орієнтовна сума</p>
          <p className="h1">{formatUAH(total)}</p>
        </div>
        <div className="caption secondary right">
          <p>Куплено {done.length} з {shopping.length}</p>
          <p>Залишилось {formatUAH(left)}</p>
        </div>
      </section>
      <ul className="checklist">
        {shopping.map(i => (
          <li key={i.id}>
            <label className={`check-row ${i.done ? 'done' : ''}`}>
              <input type="checkbox" checked={i.done} onChange={() => toggleItem(i.id)} />
              <span className="body">{i.name}</span>
              <span className="caption secondary">≈ {formatUAH(i.price)}</span>
            </label>
          </li>
        ))}
      </ul>
      {adding ? (
        <form className="add-item" onSubmit={submit}>
          <input aria-label="Назва позиції" placeholder="Назва" value={name} onChange={e => setName(e.target.value)} autoFocus />
          <input aria-label="Орієнтовна ціна, ₴" placeholder="≈ ₴" inputMode="decimal" value={price} onChange={e => setPrice(e.target.value)} />
          <button type="submit" className="btn btn-primary">Додати</button>
        </form>
      ) : (
        <button type="button" className="add-row button-text" onClick={() => setAdding(true)}>
          <span className="add-box" aria-hidden="true">+</span>Додати позицію
        </button>
      )}
      {done.length > 0 && <button type="button" className="link-more" onClick={clearDone}>Прибрати куплені ({done.length})</button>}
    </>
  );
}
