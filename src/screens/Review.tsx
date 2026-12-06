import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { Chevron, NavBar } from '../components/ui';
import { formatUAH } from '../money';
import { useStore } from '../store';

export default function Review() {
  const { id } = useParams();
  const { inbox, confirm } = useStore();
  const navigate = useNavigate();
  const record = inbox.find(r => r.id === id);
  if (!record) return <Navigate to="/inbox" replace />;

  const fields = [
    { label: 'Заклад', value: record.merchant },
    { label: 'Категорія', value: record.category, warn: record.uncertain },
    { label: 'Картка', value: record.card },
    { label: 'Дата', value: `31 жовтня 2026, ${record.time}` },
  ];

  return (
    <div className="page">
      <NavBar back="‹ Вхідні" title="Перевірка запису" />
      <div className="review-sum">
        <p className="amount-xl">{formatUAH(record.amount)}</p>
        <p className="caption secondary">Apple Pay · сьогодні, {record.time}</p>
      </div>
      <dl className="field-list">
        {fields.map(f => (
          <div key={f.label} className={`card field ${f.warn ? 'field-warn' : ''}`}>
            <dt className="caption secondary">
              {f.label}
              {f.warn && <span className="badge-warn">Перевірте</span>}
            </dt>
            <dd className="body">{f.value}<Chevron /></dd>
            {f.warn && <dd className="caption warn-text">Визначено автоматично, впевненість низька</dd>}
          </div>
        ))}
      </dl>
      <Link to="/scan" className="btn btn-dashed btn-block">Прикріпити чек</Link>
      <button type="button" className="btn btn-primary btn-block btn-l" onClick={() => { confirm(record.id); navigate('/inbox'); }}>
        Зберегти
      </button>
    </div>
  );
}
