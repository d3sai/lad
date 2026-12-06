import { useState } from 'react';
import { LargeHeader, Segmented } from '../components/ui';
import { stats, type Period } from '../data';
import { formatUAH } from '../money';

const PERIODS = [{ value: 'week', label: 'Тиждень' }, { value: 'month', label: 'Місяць' }, { value: 'year', label: 'Рік' }] as const;

export default function Stats() {
  const [period, setPeriod] = useState<Period>('month');
  const s = stats[period];
  const max = Math.max(...s.bars);

  // Кільцева діаграма: conic-gradient з часток категорій, за годинниковою стрілкою від 12-ї години.
  let acc = 0;
  const gradient = s.parts.map(p => `${p.color} ${acc}% ${(acc += p.share)}%`).join(', ');

  return (
    <div className="page">
      <LargeHeader title="Статистика" />
      <Segmented<Period> label="Період" options={PERIODS} value={period} onChange={setPeriod} />

      <div className="stats-total">
        <div>
          <p className="caption secondary">{s.label}</p>
          <p className="h1">{formatUAH(s.total)}</p>
        </div>
        <div className="pager">
          <button type="button" className="pager-btn" aria-label="Попередній період" disabled>‹</button>
          <button type="button" className="pager-btn" aria-label="Наступний період" disabled>›</button>
        </div>
      </div>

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

      <h2 className="section-label">За днями</h2>
      <div className="bars" role="img" aria-label={`Витрати за ${s.bars.length} відрізків періоду`}>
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
    </div>
  );
}
