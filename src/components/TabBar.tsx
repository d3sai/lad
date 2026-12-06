import { Link, NavLink } from 'react-router';
import { Icon } from './ui';

const tabs = [
  { to: '/inbox', label: 'Вхідні', icon: 'inbox' },
  { to: '/expenses', label: 'Витрати', icon: 'receipt-text' },
  { to: '/planning', label: 'Планування', icon: 'calendar-days' },
  { to: '/stats', label: 'Статистика', icon: 'chart-pie' },
];

const Tab = ({ to, label, icon }: (typeof tabs)[number]) => (
  <NavLink to={to} className="tab">
    <Icon name={icon} />
    <span className="tab-label">{label}</span>
  </NavLink>
);

export function TabBar() {
  return (
    <nav className="tab-bar" aria-label="Основні розділи">
      <Tab {...tabs[0]} />
      <Tab {...tabs[1]} />
      <Link to="/add" className="tab-add" aria-label="Додати витрату">
        <Icon name="plus" size={28} />
      </Link>
      <Tab {...tabs[2]} />
      <Tab {...tabs[3]} />
    </nav>
  );
}
