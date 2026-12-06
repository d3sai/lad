import type { CSSProperties } from 'react';
import { Link } from 'react-router';
import { Icon, IconBox, LargeHeader } from '../components/ui';
import { relativeDay } from '../dates';
import { formatUAH } from '../money';
import { useStore } from '../store';

const plural = (n: number) =>
  n % 10 === 1 && n % 100 !== 11 ? 'новий запис' : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? 'нові записи' : 'нових записів';

/** Порядковий номер блока для поступової появи (ЛР5: крок 80 мс). */
const step = (i: number) => ({ '--i': i }) as CSSProperties;

export default function Inbox() {
  const { inbox, expenseById, confirm, confirmAll } = useStore();
  const records = inbox.flatMap(r => { const e = expenseById(r.expenseId); return e ? [{ ...r, e }] : []; });
  const pending = records.filter(r => !r.confirmed).length;
  const allDone = pending === 0;

  return (
    <div className="page">
      <LargeHeader title="Вхідні" />
      <p className="pill stagger" style={step(0)}>
        {allDone ? 'Нових записів немає' : `${pending} ${plural(pending)}`}
      </p>

      {allDone ? (
        <div className="empty-state">
          <span className="empty-icon"><Icon name="check" size={32} className="success" /></span>
          <h2>Усі записи перевірено</h2>
          <p>Нові оплати Apple Pay з’являться тут автоматично</p>
        </div>
      ) : (
        <>
          <ul className="inbox-list">
            {records.map(({ e, ...r }, i) => (
              <li key={r.id} className="card inbox-card stagger" style={step(i + 1)}>
                <div className="inbox-head">
                  <IconBox name={e.icon} size={40} icon={22} />
                  <div className="inbox-text">
                    <span className="body">{e.merchant}</span>
                    <span className="caption secondary">{relativeDay(e.day)}, {e.time} · {e.category}</span>
                  </div>
                  <span className="amount-s">{formatUAH(e.amount)}</span>
                </div>
                <div className="inbox-actions">
                  <Link to={`/inbox/${r.id}`} className="btn btn-outline">Виправити</Link>
                  {r.confirmed ? (
                    <span className="btn btn-confirmed" role="status">✓ Підтверджено</span>
                  ) : (
                    <button type="button" className="btn btn-primary" onClick={() => confirm(r.id)}
                      aria-label={`Підтвердити: ${e.merchant}, ${formatUAH(e.amount)}`}>
                      Підтвердити
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
          <button type="button" className="btn btn-outline btn-block stagger" style={step(records.length + 1)} onClick={confirmAll}>
            Підтвердити всі
          </button>
        </>
      )}
    </div>
  );
}
