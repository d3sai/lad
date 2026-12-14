import { Link } from 'react-router';
import { Chevron, IconBox, NavBar } from '../components/ui';
import { CATEGORIES } from '../data';
import { RULES_COUNT } from '../rules';
import { plural } from '../stats';
import { useStore } from '../store';

export default function Settings() {
  const { cards, reminder, reminderDays } = useStore();
  const groups = [
    { title: 'Оплати', rows: [
      { icon: 'credit-card', title: 'Картки', sub: cards.join(', ') || 'Не додано', to: '/settings/cards' },
      { icon: 'smartphone', title: 'Автозапис Apple Pay', sub: 'Через автоматизацію «Команд»', to: '/setup' },
    ] },
    { title: 'Облік', rows: [
      { icon: 'tags', title: 'Категорії й правила', sub: `${CATEGORIES.length} категорій, ${RULES_COUNT} ${plural(RULES_COUNT, 'правило', 'правила', 'правил')}`, to: '/settings/categories' },
      { icon: 'banknote', title: 'Валюта', sub: 'Гривня, ₴', to: '/settings/currency' },
    ] },
    { title: 'Загальні', rows: [
      { icon: 'bell', title: 'Сповіщення', sub: reminder ? `Підписки — за ${reminderDays} ${plural(reminderDays, 'день', 'дні', 'днів')}` : 'Вимкнено', to: '/settings/notifications' },
      { icon: 'shield-check', title: 'Безпека даних', sub: 'Локальне зберігання, експорт', to: '/settings/data' },
    ] },
  ];

  return (
    <div className="page">
      <NavBar back="‹ Назад" title="Налаштування" />
      {groups.map(g => (
        <section key={g.title} className="settings-group">
          <h2 className="section-label inset">{g.title}</h2>
          <ul className="card group">
            {g.rows.map(r => (
              <li key={r.title}>
                <Link to={r.to} className="group-row">
                  <IconBox name={r.icon} size={30} icon={18} />
                  <span className="row-text">
                    <span className="body">{r.title}</span>
                    <span className="caption secondary">{r.sub}</span>
                  </span>
                  <Chevron />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <p className="caption secondary center footnote">Лад не підключається до банку. Усі записи зберігаються на цьому пристрої.</p>
    </div>
  );
}
