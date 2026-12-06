import { useEffect, useState, type CSSProperties } from 'react';
import { Link, NavLink, useParams } from 'react-router';
import { Icon, IconBox, LargeHeader, useScrollHint } from '../components/ui';
import { CATEGORIES, type Expense } from '../data';
import { dayMonth, MONTHS, relativeDay, today } from '../dates';
import { formatUAH } from '../money';
import { plural } from '../stats';
import { useStore } from '../store';
import Purchase from './Purchase';

const dayTitle = (iso: string) => `${relativeDay(iso)}, ${dayMonth(iso)}`;
const monthName = (ym: string) => `${MONTHS[Number(ym.slice(5)) - 1]}${ym.slice(0, 4) === today().slice(0, 4) ? '' : ` ${ym.slice(0, 4)}`}`;

export default function Expenses() {
  const { id } = useParams();
  const { expenses, lastAddedId, clearLastAdded, expenseById } = useStore();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  // Щойно додана витрата може бути з минулого місяця (дата чека) — відкриваємо її місяць, щоб її було видно.
  const [month, setMonth] = useState(() => (lastAddedId && expenseById(lastAddedId)?.day.slice(0, 7)) || today().slice(0, 7));
  const months = [...new Set([today().slice(0, 7), ...expenses.map(e => e.day.slice(0, 7))])].sort().reverse();
  const chips = useScrollHint(category);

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
  const total = visible.reduce((s, e) => s + e.amount, 0);
  const days = [...new Set(visible.map(e => e.day))].sort().reverse();
  const groups = days.map(day => ({ day, list: visible.filter(e => e.day === day).sort((a, b) => b.time.localeCompare(a.time)) }));
  const newGroup = groups.findIndex(g => g.list.some(e => e.id === lastAddedId));
  const filtered = Boolean(q || category);

  return (
    <div className={`split ${id ? 'has-detail' : ''}`}>
      <div className="page split-list expenses">
        <LargeHeader title="Витрати" />
        <label className="search">
          <Icon name="search" size={18} />
          <input type="search" placeholder="Пошук за закладом або товаром" value={query}
            onChange={e => setQuery(e.target.value)} aria-label="Пошук за закладом або товаром" />
        </label>

        <div className="summary">
          <label className="filter">
            <span className="visually-hidden">Період</span>
            <select value={month} onChange={e => setMonth(e.target.value)}>
              {months.map(m => <option key={m} value={m}>{monthName(m)}</option>)}
              <option value="all">Увесь час</option>
            </select>
          </label>
          <p className="summary-total" aria-live="polite">
            <span className="button-text">{formatUAH(total)}</span>
            <span className="caption secondary">{visible.length} {plural(visible.length, 'запис', 'записи', 'записів')}</span>
          </p>
        </div>

        <div className={`chips cat-chips${chips.more ? ' more' : ''}`} role="radiogroup" aria-label="Категорія" ref={chips.ref} onScroll={chips.onScroll}>
          {['', ...CATEGORIES].map(c => (
            <button key={c || 'all'} type="button" role="radio" aria-checked={c === category} className="chip" onClick={() => setCategory(c)}>
              {c || 'Усі'}
            </button>
          ))}
        </div>

        {expenses.length === 0 ? (
          <div className="empty-state">
            <IconBox name="receipt-text" size={56} icon={28} className="round" />
            <h2 className="h3">Ще немає витрат</h2>
            <p className="secondary">Додайте витрату вручну, відскануйте чек або налаштуйте автозапис Apple Pay.</p>
            <Link to="/add" className="btn btn-primary">Додати витрату</Link>
          </div>
        ) : groups.length === 0 && (
          <div className="empty-state">
            <h2 className="h3">Нічого не знайдено</h2>
            <p className="secondary">{month !== 'all' ? `За ${monthName(month).toLowerCase()} таких витрат немає.` : 'Таких витрат немає.'}</p>
            {month !== 'all' && <button type="button" className="btn btn-outline" onClick={() => setMonth('all')}>Шукати за весь час</button>}
            {filtered && <button type="button" className="link-more" onClick={() => { setQuery(''); setCategory(''); }}>Скинути фільтри</button>}
          </div>
        )}

        {groups.map((g, gi) => (
          <section key={g.day} style={{ '--i': Math.min(gi, 6) } as CSSProperties}
            className={`day stagger ${gi === newGroup ? 'day-new' : ''} ${newGroup >= 0 && gi > newGroup ? 'shift' : ''}`}>
            <h2 className="day-head">
              <span>{dayTitle(g.day)}</span>
              <span>{formatUAH(g.list.reduce((s, e) => s + e.amount, 0))}</span>
            </h2>
            <ul className="rows card">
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
          <span className="caption secondary">{[e.category, e.card].filter(Boolean).join(' · ')}</span>
        </span>
        <span className="amount-s">{formatUAH(e.amount)}</span>
      </NavLink>
    </li>
  );
}
