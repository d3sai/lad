import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import { IconBox, NavBar } from '../components/ui';
import { dayMonth } from '../dates';
import { formatUAH } from '../money';
import { useStore } from '../store';

const PREVIEW = 5;

export default function Purchase({ id }: { id: string }) {
  const { expenses, removeExpense } = useStore();
  const navigate = useNavigate();
  const [showAll, setShowAll] = useState(false);
  const e = expenses.find(x => x.id === id);
  if (!e) return <Navigate to="/expenses" replace />;

  const date = dayMonth(e.day, true);
  const items = e.items ?? [];
  const shown = showAll ? items : items.slice(0, PREVIEW);
  const byCategory = Object.entries(
    items.reduce<Record<string, number>>((acc, i) => ({ ...acc, [i.category]: (acc[i.category] ?? 0) + i.price }), {}),
  ).sort((a, b) => b[1] - a[1]);
  const itemsSum = items.reduce((s, i) => s + i.price, 0);

  const remove = () => {
    if (!window.confirm(`Видалити витрату «${e.merchant}» на ${formatUAH(e.amount)}?`)) return;
    removeExpense(e.id);
    navigate('/expenses', { replace: true });
  };

  return (
    <div className="page split-detail">
      <NavBar back="‹ Витрати" fallback="/expenses" title="Покупка" />
      <div className="purchase-head">
        <IconBox name={e.icon} size={56} icon={30} className="r14" />
        <div>
          <h2 className="h3">{e.merchant}</h2>
          <p className="caption secondary">{date}, {e.time}{e.card ? ` · ${e.card}` : ''}</p>
        </div>
      </div>
      <p className="amount-xl purchase-sum">{formatUAH(e.amount)}</p>

      {items.length > 0 && (
        <>
          <h3 className="section-label">Товари з чека · {items.length}</h3>
          <ul className="lines">
            {shown.map((i, n) => (
              <li key={`${i.name}-${n}`} className="line"><span>{i.name}</span><span>{formatUAH(i.price)}</span></li>
            ))}
          </ul>
          {items.length > PREVIEW && (
            <button type="button" className="link-more" aria-expanded={showAll} onClick={() => setShowAll(v => !v)}>
              {showAll ? 'Згорнути ‹' : `Показати всі ${items.length} позицій ›`}
            </button>
          )}
          <h3 className="section-label">Розподіл за категоріями</h3>
          <div className="split-bar" aria-hidden="true">
            {byCategory.map(([name, sum], i) => (
              <span key={name} className={i === 0 ? 'major' : 'minor'} style={{ flexGrow: sum }} />
            ))}
          </div>
          <ul className="legend-list">
            {byCategory.map(([name, sum], i) => (
              <li key={name} className={i === 0 ? '' : 'secondary'}>
                <span>{name} · {Math.round((sum / itemsSum) * 100)}%</span><span>{formatUAH(sum)}</span>
              </li>
            ))}
          </ul>
        </>
      )}

      {items.length === 0 && (
        <Link to={`/scan?attach=${e.id}`} className="btn btn-dashed btn-block purchase-attach">Прикріпити чек</Link>
      )}

      <div className="btn-pair">
        <button type="button" className="btn btn-outline btn-m" onClick={() => navigate(`/add?edit=${e.id}`)}>Редагувати</button>
        <button type="button" className="btn btn-danger btn-m" onClick={remove}>Видалити</button>
      </div>
    </div>
  );
}
