import { useEffect, useState } from 'react';
import { NavLink, useParams } from 'react-router';
import { Icon, IconBox, LargeHeader } from '../components/ui';
import { CATEGORIES, type Expense } from '../data';
import { dayMonth, MONTHS, relativeDay, today } from '../dates';
import { formatUAH } from '../money';
import { useStore } from '../store';
import Purchase from './Purchase';

const dayTitle = (iso: string) => `${relativeDay(iso)}, ${dayMonth(iso)}`;
const monthName = (ym: string) => `${MONTHS[Number(ym.slice(5)) - 1]}${ym.slice(0, 4) === today().slice(0, 4) ? '' : ` ${ym.slice(0, 4)}`}`;

export default function Expenses() {
  const { id } = useParams();
  const { expenses, lastAddedId, clearLastAdded } = useStore();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const { expenseById } = useStore();
  // Щойно додана витрата може бути з минулого місяця (дата чека) — відкриваємо її місяць, щоб її було видно.
  const [month, setMonth] = useState(() => (lastAddedId && expenseById(lastAddedId)?.day.slice(0, 7)) || today().slice(0, 7));
  const months = [...new Set([today().slice(0, 7), ...expenses.map(e => e.day.slice(0, 7))])].sort().reverse();

  // Підсвітка нового рядка (ЛР5) показується один раз.
  useEffect(() => {
    if (!lastAddedId) return;
    const t = window.setTimeout(clearLastAdded, 1200);
    return () => window.clearTimeout(t);
  }, [lastAddedId, clearLastAdded]);

  const q = query.trim().toLowerCase();
  const visible = expenses.filter(
    e => (month === 'all' || e.day.startsWith(month)) && (!category || e.category === category)
      && (!q || e.merchant.toLowerCase().includes(q) || e.items?.some(i => i.name.toLowerCase().includes(q))),
  );
  const days = [...new Set(visible.map(e => e.day))].sort().reverse();
  const groups = days.map(day => ({ day, list: visible.filter(e => e.day === day).sort((a, b) => b.time.localeCompare(a.time)) }));
  const newGroup = groups.findIndex(g => g.list.some(e => e.id === lastAddedId));

  return (
    <div className={`split ${id ? 'has-detail' : ''}`}>
      <div className="page split-list">
        <LargeHeader title="Витрати" />
        <label className="search">
          <Icon name="search" size={18} />
          <input type="search" placeholder="Пошук за закладом або товаром" value={query}
            onChange={e => setQuery(e.target.value)} aria-label="Пошук за закладом або товаром" />
        </label>
        <div className="filters">
          <label className="filter">
            <span className="visually-hidden">Період</span>
            <select value={month} onChange={e => setMonth(e.target.value)}>
              {months.map(m => <option key={m} value={m}>Період: {monthName(m)}</option>)}
              <option value="all">Період: Усі</option>
            </select>
          </label>
          <label className="filter">
            <span className="visually-hidden">Категорія</span>
            <select value={category} onChange={e => setCategory(e.target.value)}>
              <option value="">Категорія: Усі</option>
              {CATEGORIES.map(c => <option key={c} value={c}>Категорія: {c}</option>)}
            </select>
          </label>
        </div>

        {groups.length === 0 && <p className="empty-note secondary">Нічого не знайдено</p>}
        {groups.map((g, gi) => (
          <section key={g.day} className={`day ${gi === newGroup ? 'day-new' : ''} ${newGroup >= 0 && gi > newGroup ? 'shift' : ''}`}>
            <h2 className="day-head">
              <span>{dayTitle(g.day)}</span>
              <span>{formatUAH(g.list.reduce((s, e) => s + e.amount, 0))}</span>
            </h2>
            <ul className="rows">
              {g.list.map(e => <ExpenseRow key={e.id} e={e} isNew={e.id === lastAddedId} />)}
            </ul>
          </section>
        ))}
      </div>
      {id ? <Purchase id={id} /> : <div className="split-empty secondary">Оберіть покупку зі списку</div>}
    </div>
  );
}

function ExpenseRow({ e, isNew }: { e: Expense; isNew: boolean }) {
  return (
    <li className={`row-wrap ${isNew ? 'row-new' : ''}`}>
      <NavLink to={`/expenses/${e.id}`} className="row">
        <IconBox name={e.icon} />
        <span className="row-text">
          <span className="body">{e.merchant}</span>
          <span className="caption secondary">{e.category}</span>
        </span>
        <span className="amount-s">{formatUAH(e.amount)}</span>
      </NavLink>
    </li>
  );
}
