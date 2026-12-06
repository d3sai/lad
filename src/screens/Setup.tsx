import { useNavigate } from 'react-router';
import { NavBar } from '../components/ui';
import { ONBOARDED, useStore } from '../store';


const steps = [
  { title: 'Відкрийте «Команди»', text: 'Вкладка «Автоматизація» → «Нова автоматизація».' },
  { title: 'Оберіть тригер «Гаманець»', text: 'Позначте свої картки та «Виконувати одразу».' },
  { title: 'Додайте дію «Лад: Записати покупку»', text: 'Передайте поля «Продавець» і «Сума».' },
  { title: 'Збережіть автоматизацію', text: 'Готово — наступна оплата з’явиться у «Вхідних».' },
];

export default function Setup() {
  const navigate = useNavigate();
  const { addTestRecord } = useStore();
  const finish = () => {
    localStorage.setItem(ONBOARDED, '1');
    navigate('/inbox');
  };

  return (
    <div className="page setup">
      <NavBar
        back="‹ Назад"
        right={<button type="button" className="nav-side nav-right secondary" onClick={finish}>Пропустити</button>}
      />
      <h1 className="h1 setup-title">Налаштуйте автозапис</h1>
      <p className="caption secondary setup-lead">Одна автоматизація в «Командах» — і кожна оплата Apple Pay записуватиметься сама.</p>
      <ol className="steps">
        {steps.map((s, i) => (
          <li key={s.title} className="card step">
            <span className="step-num" aria-hidden="true">{i + 1}</span>
            <div>
              <h2 className="button-text">{s.title}</h2>
              <p className="caption secondary">{s.text}</p>
            </div>
          </li>
        ))}
      </ol>
      <div className="setup-actions">
        <button type="button" className="btn btn-primary btn-block btn-l h3" onClick={finish}>Відкрити Команди</button>
        <button type="button" className="btn btn-outline btn-block btn-l h3" onClick={() => { addTestRecord(); finish(); }}>
          Перевірити тестовою оплатою
        </button>
      </div>
    </div>
  );
}
