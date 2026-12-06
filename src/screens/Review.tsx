import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { Chevron, NavBar } from '../components/ui';
import { CATEGORIES, CATEGORY_ICON, type Category } from '../data';
import { dayMonth, relativeDay } from '../dates';
import { formatUAH } from '../money';
import { guess } from '../rules';
import { useStore } from '../store';

export default function Review() {
  const { id } = useParams();
  const { inbox, cards, expenseById, updateExpense, confirm } = useStore();
  const navigate = useNavigate();
  const record = inbox.find(r => r.id === id);
  const expense = record && expenseById(record.expenseId);
  const [draft, setDraft] = useState(expense);
  if (!record || !expense || !draft) return <Navigate to="/inbox" replace />;

  const set = (fields: Partial<typeof draft>) => setDraft({ ...draft, ...fields });
  const warn = record.uncertain && draft.category === expense.category;
  const cardOptions = [...new Set([...cards, 'Apple Pay', draft.card ?? 'Apple Pay'])];

  const save = () => {
    // Якщо категорію змінено вручну, іконку беремо за закладом або за категорією.
    const g = guess(draft.merchant);
    const icon = draft.category === expense.category ? draft.icon : g.sure && g.category === draft.category ? g.icon : CATEGORY_ICON[draft.category];
    updateExpense(expense.id, { ...draft, merchant: draft.merchant.trim() || expense.merchant, icon }, true);
    confirm(record.id);
    navigate('/inbox');
  };

  return (
    <div className="page">
      <NavBar back="‹ Вхідні" title="Перевірка запису" />
      <div className="review-sum">
        <p className="amount-xl">{formatUAH(draft.amount)}</p>
        <p className="caption secondary">Apple Pay · {relativeDay(draft.day).toLowerCase()}, {draft.time}</p>
      </div>
      <dl className="field-list">
        <div className="card field">
          <dt className="caption secondary"><label htmlFor="f-merchant">Заклад</label></dt>
          <dd className="body"><input id="f-merchant" className="field-input" value={draft.merchant} onChange={e => set({ merchant: e.target.value })} /></dd>
        </div>
        <div className={`card field ${warn ? 'field-warn' : ''}`}>
          <dt className="caption secondary">
            Категорія
            {warn && <span className="badge-warn">Перевірте</span>}
          </dt>
          <dd className="body">
            {draft.category}<Chevron />
            <select className="field-overlay" aria-label="Категорія" value={draft.category} onChange={e => set({ category: e.target.value as Category })}>
              {CATEGORIES.map(c => <option key={c}>{c}</option>)}
            </select>
          </dd>
          {warn && <dd className="caption warn-text">Визначено автоматично, впевненість низька</dd>}
        </div>
        <div className="card field">
          <dt className="caption secondary">Картка</dt>
          <dd className="body">
            {draft.card ?? 'Apple Pay'}<Chevron />
            <select className="field-overlay" aria-label="Картка" value={draft.card ?? 'Apple Pay'} onChange={e => set({ card: e.target.value })}>
              {cardOptions.map(c => <option key={c}>{c}</option>)}
            </select>
          </dd>
        </div>
        <div className="card field">
          <dt className="caption secondary">Дата</dt>
          <dd className="body">
            {dayMonth(draft.day, true)}, {draft.time}<Chevron />
            <input type="datetime-local" className="field-overlay" aria-label="Дата й час" value={`${draft.day}T${draft.time}`}
            onChange={e => { const [day, time] = e.target.value.split('T'); if (day && time) set({ day, time: time.slice(0, 5) }); }} />
          </dd>
        </div>
      </dl>
      <Link to={`/scan?attach=${expense.id}`} className="btn btn-dashed btn-block">
        Прикріпити чек
      </Link>
      <button type="button" className="btn btn-primary btn-block btn-l" onClick={save}>Зберегти</button>
    </div>
  );
}
