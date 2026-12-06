import { Link } from 'react-router';
import { IconBox } from '../components/ui';

const features = [
  { icon: 'smartphone', title: 'Автозапис Apple Pay', text: 'Кожна оплата телефоном потрапляє у «Вхідні».' },
  { icon: 'lock', title: 'Без доступу до банку', text: 'Жодних паролів і банківських API — дані лише на пристрої.' },
  { icon: 'bell', title: 'Нагадування про підписки', text: 'Попередимо за кілька днів до списання.' },
];

export default function Welcome() {
  return (
    <div className="page welcome">
      <div className="app-logo" aria-hidden="true" />
      <h1 className="amount-xl">Лад</h1>
      <p className="lead">Облік витрат без зайвих рухів: покупки записуються самі, ви лише підтверджуєте.</p>
      <ul className="features">
        {features.map(f => (
          <li key={f.title}>
            <IconBox name={f.icon} size={44} icon={24} />
            <div>
              <h2 className="h3">{f.title}</h2>
              <p className="secondary">{f.text}</p>
            </div>
          </li>
        ))}
      </ul>
      <Link to="/setup" className="btn btn-primary btn-block btn-xl welcome-cta">Почати</Link>
    </div>
  );
}
