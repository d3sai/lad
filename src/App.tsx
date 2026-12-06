import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router';
import { TabBar } from './components/TabBar';
import { ONBOARDED, useStore } from './store';
import Welcome from './screens/Welcome';
import Setup from './screens/Setup';
import Inbox from './screens/Inbox';
import Review from './screens/Review';
import Expenses from './screens/Expenses';
import AddExpense from './screens/AddExpense';
import Scan from './screens/Scan';
import Planning from './screens/Planning';
import Stats from './screens/Stats';
import Settings from './screens/Settings';
import SettingsPage from './screens/SettingsPage';
import SubscriptionEdit from './screens/SubscriptionEdit';
import Capture from './screens/Capture';
import { dayMonth, daysBetween, nextCharge, today } from './dates';
import { formatUAH } from './money';

const titles: Record<string, string> = {
  welcome: 'Вітання', setup: 'Налаштування автозапису', inbox: 'Вхідні', expenses: 'Витрати', add: 'Нова витрата',
  scan: 'Сканування чека', planning: 'Планування', stats: 'Статистика', settings: 'Налаштування',
};

export default function App() {
  const { pathname } = useLocation();
  const { toast, showToast, reminder, reminderDays, subscriptions, ready } = useStore();
  const section = pathname.split('/')[1];
  const withTabs = !['welcome', 'setup'].includes(section);

  useEffect(() => {
    document.title = `${titles[section] ?? 'Лад'} · Лад`;
    window.scrollTo(0, 0);
  }, [pathname, section]);

  // Нагадування про найближче списання підписки — раз на день під час відкриття застосунку.
  useEffect(() => {
    const key = 'lad:reminded';
    if (!ready || !reminder || localStorage.getItem(key) === today()) return;
    const soon = subscriptions
      .map(s => ({ ...s, date: nextCharge(s.day) }))
      .filter(s => daysBetween(today(), s.date) <= reminderDays)
      .sort((a, b) => a.date.localeCompare(b.date))[0];
    if (!soon) return;
    localStorage.setItem(key, today());
    showToast(`${dayMonth(soon.date)} списання: ${soon.name}, ${formatUAH(soon.amount)}`, 5000, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  return (
    <div className={`app ${withTabs ? 'with-tabs' : ''}`}>
      <main className="screen" key={pathname}>
        <Routes>
          <Route path="/" element={<Navigate to={localStorage.getItem(ONBOARDED) ? '/inbox' : '/welcome'} replace />} />
          <Route path="/welcome" element={<Welcome />} />
          <Route path="/setup" element={<Setup />} />
          <Route path="/inbox" element={<Inbox />} />
          <Route path="/inbox/:id" element={<Review />} />
          <Route path="/expenses/:id?" element={<Expenses />} />
          <Route path="/add" element={<AddExpense />} />
          <Route path="/scan" element={<Scan />} />
          <Route path="/planning" element={<Navigate to="/planning/subscriptions" replace />} />
          <Route path="/planning/:tab" element={<Planning />} />
          <Route path="/planning/subscriptions/:sid" element={<SubscriptionEdit />} />
          <Route path="/stats" element={<Stats />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/settings/:page" element={<SettingsPage />} />
          <Route path="/capture" element={<Capture />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <div className="toast" role="status" aria-live="polite">
        {toast && <span className={`toast-body ${toast.info ? 'info' : ''}`}>{toast.info ? '' : '✓ '}{toast.text}</span>}
      </div>
      {withTabs && <TabBar />}
    </div>
  );
}
