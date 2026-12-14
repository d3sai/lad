import { useState, type FormEvent } from 'react';
import { Navigate, useParams } from 'react-router';
import { Icon, IconBox, NavBar, Toggle } from '../components/ui';
import { CATEGORIES, CATEGORY_ICON } from '../data';
import { today } from '../dates';
import { formatUAH } from '../money';
import { RULES } from '../rules';
import { plural } from '../stats';
import { useStore } from '../store';

const TITLES: Record<string, string> = {
  cards: 'Картки', categories: 'Категорії й правила', currency: 'Валюта', notifications: 'Сповіщення', data: 'Безпека даних',
};

export default function SettingsPage() {
  const { page = '' } = useParams();
  if (!TITLES[page]) return <Navigate to="/settings" replace />;
  return (
    <div className="page">
      <NavBar back="‹ Назад" fallback="/settings" title={TITLES[page]} />
      {page === 'cards' && <Cards />}
      {page === 'categories' && <Categories />}
      {page === 'currency' && <Currency />}
      {page === 'notifications' && <Notifications />}
      {page === 'data' && <DataPage />}
    </div>
  );
}

function Cards() {
  const { cards, addCard, removeCard } = useStore();
  const [type, setType] = useState('Visa');
  const [digits, setDigits] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(digits)) return;
    addCard(`${type} •• ${digits}`);
    setDigits('');
  };
  return (
    <>
      <ul className="card group settings-list">
        {cards.length === 0 && <li className="group-row secondary">Карток ще немає</li>}
        {cards.map(c => (
          <li key={c} className="group-row">
            <IconBox name="credit-card" size={30} icon={18} />
            <span className="row-text"><span className="body">{c}</span></span>
            <button type="button" className="inline-action danger" onClick={() => { if (window.confirm(`Видалити картку ${c}?`)) removeCard(c); }}>Видалити</button>
          </li>
        ))}
      </ul>
      <form className="inline-form" onSubmit={submit}>
        <select aria-label="Платіжна система" value={type} onChange={e => setType(e.target.value)}>
          <option>Visa</option><option>Mastercard</option><option>Картка</option>
        </select>
        <input aria-label="Останні 4 цифри" placeholder="Останні 4 цифри" inputMode="numeric" maxLength={4} value={digits}
          onChange={e => setDigits(e.target.value.replace(/\D/g, ''))} />
        <button type="submit" className="btn btn-primary" disabled={digits.length !== 4}>Додати</button>
      </form>
      <p className="caption secondary footnote">Номер картки не зберігається — лише назва й останні 4 цифри, щоб розрізняти оплати.</p>
    </>
  );
}

function Categories() {
  const { expenses } = useStore();
  const month = today().slice(0, 7);
  return (
    <>
      <h2 className="section-label inset">Категорії · витрати за місяць</h2>
      <ul className="card group settings-list">
        {CATEGORIES.map(c => {
          const list = expenses.filter(e => e.category === c && e.day.startsWith(month));
          return (
            <li key={c} className="group-row">
              <IconBox name={CATEGORY_ICON[c]} size={30} icon={18} />
              <span className="row-text"><span className="body">{c}</span><span className="caption secondary">{list.length} {plural(list.length, 'запис', 'записи', 'записів')}</span></span>
              <span className="amount-s">{formatUAH(list.reduce((s, e) => s + e.amount, 0))}</span>
            </li>
          );
        })}
      </ul>
      <h2 className="section-label inset">Правила автозапису</h2>
      <ul className="card group settings-list">
        {RULES.map(r => (
          <li key={r.words[0]} className="group-row">
            <IconBox name={r.icon} size={30} icon={18} />
            <span className="row-text wrap"><span className="body">{r.category}</span><span className="caption secondary">{r.words.join(', ')}</span></span>
          </li>
        ))}
      </ul>
      <p className="caption secondary footnote">Якщо назва закладу містить одне з цих слів, оплату віднесено до категорії автоматично. Інакше запис у «Вхідних» позначено «Перевірте».</p>
    </>
  );
}

function Currency() {
  return (
    <>
      <ul className="card group settings-list" role="radiogroup" aria-label="Валюта">
        <li className="group-row" role="radio" aria-checked="true">
          <IconBox name="banknote" size={30} icon={18} />
          <span className="row-text"><span className="body">Гривня</span><span className="caption secondary">UAH, ₴</span></span>
          <Icon name="check" size={22} className="success" />
        </li>
      </ul>
      <p className="caption secondary footnote">Оплати Apple Pay в Україні проходять у гривнях, тому облік ведеться в одній валюті.</p>
    </>
  );
}

function Notifications() {
  const { reminder, setReminder, reminderDays, setReminderDays } = useStore();
  return (
    <>
      <div className="card settings-card">
        <button type="button" role="switch" aria-checked={reminder} className="setting-row" onClick={() => setReminder(!reminder)}>
          <span className="body">Нагадувати про списання</span>
          <Toggle checked={reminder} />
        </button>
        <label className={`setting-row ${reminder ? '' : 'is-disabled'}`}>
          <span className="body">Коли</span>
          <select className="inline-select secondary" value={reminderDays} disabled={!reminder} onChange={e => setReminderDays(Number(e.target.value))}>
            <option value={1}>За 1 день ›</option>
            <option value={2}>За 2 дні ›</option>
            <option value={3}>За 3 дні ›</option>
          </select>
        </label>
      </div>
      <p className="caption secondary footnote">Нагадування показується, коли ви відкриваєте Лад. Нові оплати з «Команд» одразу з’являються у «Вхідних».</p>
    </>
  );
}

function DataPage() {
  const { expenses, resetDemo, clearAll, showToast } = useStore();
  const exportCsv = () => {
    const q = (s: string) => `"${s.replace(/"/g, '""')}"`;
    const rows = [['Дата', 'Час', 'Заклад', 'Категорія', 'Сума', 'Картка'].join(';'),
      ...[...expenses].sort((a, b) => (a.day + a.time).localeCompare(b.day + b.time))
        .map(e => [e.day, e.time, q(e.merchant), e.category, e.amount.toFixed(2).replace('.', ','), q(e.card ?? '')].join(';'))];
    const url = URL.createObjectURL(new Blob(['﻿' + rows.join('\n')], { type: 'text/csv;charset=utf-8' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `lad-${today()}.csv` });
    a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <>
      <p className="body secondary data-text">Записи зберігаються лише в цьому браузері на цьому пристрої. Лад не підключається до банку.</p>
      <div className="data-actions">
        <button type="button" className="btn btn-outline btn-block btn-l" onClick={exportCsv} disabled={!expenses.length}>Експортувати витрати (CSV)</button>
        <button type="button" className="btn btn-outline btn-block btn-l" onClick={() => {
          if (window.confirm('Замінити поточні записи демонстраційними?')) { resetDemo(); showToast('Демо-дані відновлено'); }
        }}>Відновити демо-дані</button>
        <button type="button" className="btn btn-danger btn-block btn-l" onClick={() => {
          if (window.confirm('Видалити всі витрати, підписки й список покупок? Це не можна скасувати.')) { clearAll(); showToast('Дані видалено'); }
        }}>Видалити всі дані</button>
      </div>
    </>
  );
}
