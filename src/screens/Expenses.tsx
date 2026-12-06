import { useEffect, useState } from 'react';
import { NavLink, useParams } from 'react-router';
import { Icon, IconBox, LargeHeader } from '../components/ui';
import { CATEGORIES, TODAY, type Expense } from '../data';
import { formatUAH } from '../money';
import { useStore } from '../store';
import Purchase from './Purchase';

const dayTitle = (iso: string) => {
  const d = new Date(iso + 'T12:00:00');
  const date = d.toLocaleDateString('uk-UA', { day: 'numeric', month: 'long' });
  const diff = Math.round((Date.parse(TODAY) - Date.parse(iso)) / 86_400_000);
  const name = diff === 0 ? 'Сьогодні' : diff === 1 ? 'Учора' : d.toLocaleDateString('uk-UA', { weekday: 'long' });
  return `${name[0].toUpperCase()}${name.slice(1)}, ${date}`;
};

export default function Expenses() {
  const { id } = useParams();
  const { expenses, lastAddedId, clearLastAdded } = useStore();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [month, setMonth] = useState('2026-10');

  // Підсвітка нового рядка (ЛР5) показується один раз.
  useEffect(() => {
    if (!lastAddedId) return;
    const t = window.setTimeout(clearLastAdded, 1200);
    return () => window.clearTimeout(t);
  }, [lastAddedId, clearLastAdded]);

  const q = query.trim().toLowerCase();
  const visible = expenses.filter(
    e => e.day.startsWith(month) && (!category || e.category === category) && (!q || e.merchant.toLowerCase().includes(q)),
  );
  const days = [...new Set(visible.map(e => e.day))].sort().reverse();
  const groups = days.map(day => ({ day, list: visible.filter(e => e.day === day) }));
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
              <option value="2026-10">Період: Жовтень</option>
              <option value="2026-09">Період: Вересень</option>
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
