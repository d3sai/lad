import { useState } from 'react';
import { LargeHeader, Segmented } from '../components/ui';
import { today } from '../dates';
import { formatUAH } from '../money';
import { compute, range, type Period } from '../stats';
import { useStore } from '../store';

const PERIODS = [{ value: 'week', label: 'Тиждень' }, { value: 'month', label: 'Місяць' }, { value: 'year', label: 'Рік' }] as const;

export default function Stats() {
  const { expenses } = useStore();
  const [period, setPeriod] = useState<Period>('month');
  const [offset, setOffset] = useState(0);
  const now = today();
  const s = compute(expenses, period, offset, now);
  const max = Math.max(...s.bars, 1);
  const earliest = expenses.reduce((m, e) => (e.day < m ? e.day : m), now);
  const hasPrev = range(period, offset + 1, now).to >= earliest;

  // Кільцева діаграма: conic-gradient з часток категорій, за годинниковою стрілкою від 12-ї години.
  let acc = 0;
  const gradient = s.parts.map(p => `${p.color} ${(acc / s.total) * 100}% ${((acc += p.amount) / s.total) * 100}%`).join(', ');

  return (
    <div className="page">
      <LargeHeader title="Статистика" />
      <Segmented<Period> label="Період" options={PERIODS} value={period} onChange={p => { setPeriod(p); setOffset(0); }} />

      <div className="stats-total">
        <div>
          <p className="caption secondary">{s.label}</p>
          <p className="h1">{formatUAH(s.total)}</p>
        </div>
        <div className="pager">
          <button type="button" className="pager-btn" aria-label="Попередній період" disabled={!hasPrev} onClick={() => setOffset(o => o + 1)}>‹</button>
          <button type="button" className="pager-btn" aria-label="Наступний період" disabled={offset === 0} onClick={() => setOffset(o => o - 1)}>›</button>
        </div>
      </div>

      {s.empty ? (
        <p className="empty-note secondary">Витрат за цей період немає</p>
      ) : (
        <>
          <div className="donut-wrap">
            <div className="donut" style={{ background: `conic-gradient(${gradient})` }} role="img"
              aria-label={s.parts.map(p => `${p.name} ${p.share}%`).join(', ')} />
            <ul className="legend">
              {s.parts.map(p => (
                <li key={p.name}>
                  <span className="dot" style={{ background: p.color }} aria-hidden="true" />
                  <span className="caption">{p.name} · {p.share}%</span>
                  <span className="caption-strong">{formatUAH(p.amount)}</span>
                </li>
              ))}
            </ul>
          </div>

          <h2 className="section-label">{period === 'year' ? 'За місяцями' : 'За днями'}</h2>
          <div className="bars" role="img" aria-label={`Найбільша сума за ${period === 'year' ? 'місяць' : 'день'}: ${formatUAH(max)}`}>
            {s.bars.map((h, i) => <span key={i} style={{ height: `${(h / max) * 100}%` }} />)}
          </div>
          <div className="ticks caption secondary" aria-hidden="true">
            {s.ticks.map(t => <span key={t}>{t}</span>)}
          </div>

          <h2 className="section-label">Топ магазинів</h2>
          <ol className="top">
            {s.top.map((t, i) => (
              <li key={t.name}>
                <span className="rank">{i + 1}</span>
                <span className="row-text">
                  <span className="body">{t.name}</span>
                  <span className="caption secondary">{t.count}</span>
                </span>
                <span className="amount-s">{formatUAH(t.amount)}</span>
              </li>
            ))}
          </ol>
        </>
      )}
    </div>
  );
}
