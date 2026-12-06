import { Link } from 'react-router';
import { Chevron, IconBox, NavBar } from '../components/ui';

const groups = [
  { title: 'Оплати', rows: [
    { icon: 'credit-card', title: 'Картки', sub: 'Visa •• 4821, Mastercard •• 1093' },
    { icon: 'smartphone', title: 'Автозапис Apple Pay', sub: 'Увімкнено', to: '/setup' },
  ] },
  { title: 'Облік', rows: [
    { icon: 'tags', title: 'Категорії й правила', sub: '9 категорій, 14 правил' },
    { icon: 'banknote', title: 'Валюта', sub: 'Гривня, ₴' },
  ] },
  { title: 'Загальні', rows: [
    { icon: 'bell', title: 'Сповіщення', sub: 'Нові записи, підписки' },
    { icon: 'shield-check', title: 'Безпека даних', sub: 'Face ID, локальне зберігання' },
  ] },
];

export default function Settings() {
  return (
    <div className="page">
      <NavBar back="‹ Назад" title="Налаштування" />
      {groups.map(g => (
        <section key={g.title} className="settings-group">
          <h2 className="section-label inset">{g.title}</h2>
          <ul className="card group">
            {g.rows.map(r => {
              const body = (
                <>
                  <IconBox name={r.icon} size={30} icon={18} />
                  <span className="row-text">
                    <span className="body">{r.title}</span>
                    <span className="caption secondary">{r.sub}</span>
                  </span>
                  <Chevron />
                </>
              );
              return <li key={r.title}>{r.to ? <Link to={r.to} className="group-row">{body}</Link> : <div className="group-row">{body}</div>}</li>;
            })}
          </ul>
        </section>
      ))}
      <p className="caption secondary center footnote">Лад не підключається до банку. Усі записи зберігаються на цьому пристрої.</p>
    </div>
  );
}
